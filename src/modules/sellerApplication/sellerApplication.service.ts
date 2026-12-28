import { ObjectId } from "mongodb";
import { connectDb } from "../../config/db.ts";
import { AppError } from "../../utils/AppError.ts";
import { notify } from "../../utils/notify.ts";
import { joinOne, paginate, searchIn } from "../../utils/query.ts";
import type {
    ApplicationDecision,
    ListApplications,
} from "./sellerApplication.validation.ts";

export const getApplications = async (query: ListApplications) => {
    const { status, search, page } = query;
    const db = await connectDb();

    return paginate(
        db.collection("sellerApplications"),
        [
            { $match: status ? { status } : {} },
            ...joinOne("users", "userId", "user", [
                "name",
                "email",
                "profileImage",
            ]),
            {
                $match: searchIn(
                    ["businessName", "user.name", "user.email"],
                    search
                ),
            },
            { $sort: { createdAt: -1, _id: -1 } },
        ],
        page
    );
};

export const decideApplication = async (
    id: string,
    status: ApplicationDecision,
    adminId: string
) => {
    const db = await connectDb();

    // "status: pending" means one application can only be decided once.
    const application = await db
        .collection("sellerApplications")
        .findOneAndUpdate(
            { _id: new ObjectId(id), status: "pending" },
            {
                $set: {
                    status,
                    reviewedBy: new ObjectId(adminId),
                    reviewedAt: new Date(),
                },
            },
            { returnDocument: "after" }
        );
    if (!application) {
        throw new AppError(409, "This application was already reviewed");
    }

    if (status === "approved") {
        await db.collection("users").updateOne(
            { _id: application.userId, role: "user" },
            {
                $set: {
                    role: "seller",
                    sellerStatus: "approved",
                    businessName: application.businessName,
                    businessDescription: application.businessDescription,
                    updatedAt: new Date(),
                },
            }
        );
    }

    await notify(
        application.userId,
        status === "approved"
            ? "Your seller application is approved. You can add listings now."
            : "Your seller application was not approved."
    );
    return application;
};
