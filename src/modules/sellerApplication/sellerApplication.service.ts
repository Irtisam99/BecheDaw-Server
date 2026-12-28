import { ObjectId } from "mongodb";
import { connectDb } from "../../config/db.ts";
import { AppError } from "../../utils/AppError.ts";
import { notify } from "../../utils/notify.ts";
import { joinOne, paginate, searchIn } from "../../utils/query.ts";
import type {
    ApplicationDecision,
    CreateApplication,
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

    // A buyer has no sellerStatus. A new seller has "pending" or "rejected".
    const users = db.collection("users");
    if (status === "approved") {
        await users.updateOne(
            {
                _id: application.userId,
                role: { $in: ["user", "seller"] },
                sellerStatus: { $nin: ["approved", "suspended"] },
            },
            {
                $set: {
                    role: "seller",
                    sellerStatus: "approved",
                    businessName: application.businessName,
                    businessDescription: application.businessDescription,
                    sellerApprovedAt: new Date(), // for the statistics
                    updatedAt: new Date(),
                },
            }
        );
    } else {
        // A buyer stays a buyer. A new seller is rejected.
        await users.updateOne(
            { _id: application.userId, role: "seller", sellerStatus: "pending" },
            { $set: { sellerStatus: "rejected", updatedAt: new Date() } }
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

// The newest application of one person, or null if there is none
export const getMyApplication = async (userId: string) => {
    const db = await connectDb();
    return db
        .collection("sellerApplications")
        .findOne(
            { userId: new ObjectId(userId) },
            { sort: { createdAt: -1 }, projection: { reviewedBy: 0 } }
        );
};

export const createApplication = async (
    userId: string,
    data: CreateApplication
) => {
    const db = await connectDb();

    // "upsert" means: find a waiting application, or add this one if there is none.
    const result = await db.collection("sellerApplications").updateOne(
        { userId: new ObjectId(userId), status: "pending" },
        { $setOnInsert: { ...data, createdAt: new Date() } },
        { upsert: true }
    );
    if (result.upsertedCount === 0) {
        throw new AppError(409, "You already have an application waiting");
    }

    // A rejected seller who tries again waits for the admin again.
    await db.collection("users").updateOne(
        { _id: new ObjectId(userId), role: "seller", sellerStatus: "rejected" },
        { $set: { sellerStatus: "pending", updatedAt: new Date() } }
    );
};
