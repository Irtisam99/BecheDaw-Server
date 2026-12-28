import { ObjectId } from "mongodb";
import { connectDb } from "../../config/db.ts";
import { AppError } from "../../utils/AppError.ts";
import { notify } from "../../utils/notify.ts";
import { joinOne, paginate, searchIn } from "../../utils/query.ts";
import { decideApplication } from "../sellerApplication/sellerApplication.service.ts";
import type { ListUsers, SellerDecision, UpdateMe } from "./user.validation.ts";

export const getUsers = async (query: ListUsers) => {
    const { role, sellerStatus, search, page } = query;
    const db = await connectDb();

    return paginate(
        db.collection("users"),
        [
            {
                $match: {
                    role,
                    ...(sellerStatus && { sellerStatus }),
                    ...searchIn(["name", "email", "businessName"], search),
                },
            },
            { $sort: { createdAt: -1, _id: -1 } },
        ],
        page
    );
};

// One person, with what they bought. For a seller: their listings and sales too.
export const getUserDetails = async (id: string) => {
    const _id = new ObjectId(id);
    const db = await connectDb();

    const user = await db.collection("users").findOne({ _id });
    if (!user) throw new AppError(404, "User not found");

    // These don't need each other, so run them at the same time.
    const [orders, listings, sales] = await Promise.all([
        db
            .collection("orders")
            .aggregate([
                { $match: { buyerId: _id } },
                { $sort: { createdAt: -1 } },
                { $limit: 5 },
                ...joinOne("listings", "listingId", "listing", ["title"]),
            ])
            .toArray(),
        db
            .collection("listings")
            .find({ sellerId: _id, status: { $ne: "removed" } })
            .project({ title: 1, price: 1, status: 1, images: 1 })
            .sort({ createdAt: -1 })
            .limit(5)
            .toArray(),
        db
            .collection("orders")
            .aggregate([
                {
                    $match: {
                        sellerId: _id,
                        paymentStatus: "paid",
                        status: { $ne: "cancelled" },
                    },
                },
                {
                    $group: {
                        _id: null,
                        count: { $sum: 1 },
                        revenue: { $sum: "$amount" },
                    },
                },
            ])
            .toArray(),
    ]);

    return {
        user,
        orders,
        listings,
        sales: { count: sales[0]?.count ?? 0, revenue: sales[0]?.revenue ?? 0 },
    };
};

export const setBanned = async (id: string, isBanned: boolean) => {
    const _id = new ObjectId(id);
    const db = await connectDb();

    // Admins can't be banned, so an admin can't lock everyone out.
    const user = await db
        .collection("users")
        .findOneAndUpdate(
            { _id, role: { $ne: "admin" } },
            { $set: { isBanned, updatedAt: new Date() } },
            { returnDocument: "after" }
        );
    if (!user) throw new AppError(404, "User not found");

    // Log a banned person out everywhere.
    if (isBanned) await db.collection("session").deleteMany({ userId: _id });
    return user;
};

export const promoteToSeller = async (id: string) => {
    const _id = new ObjectId(id);
    const db = await connectDb();

    const user = await db.collection("users").findOneAndUpdate(
        { _id, role: "user" },
        {
            $set: {
                role: "seller",
                sellerStatus: "approved",
                sellerApprovedAt: new Date(), // for the statistics
                updatedAt: new Date(),
            },
        },
        { returnDocument: "after" }
    );
    if (!user) throw new AppError(409, "Only a buyer can be made a seller");

    // If they had applied, that application is finished now.
    await db
        .collection("sellerApplications")
        .updateMany(
            { userId: _id, status: "pending" },
            { $set: { status: "approved", reviewedAt: new Date() } }
        );
    await notify(_id, "You are a seller now. You can add your first listing.");
    return user;
};

// Which status a seller must have now, before we can give the new one.
const allowedFrom: Record<SellerDecision, string[]> = {
    approved: ["pending", "rejected", "suspended"],
    rejected: ["pending"],
    suspended: ["approved"],
};

const sellerMessages: Record<SellerDecision, string> = {
    approved: "Your seller account is approved. You can add listings now.",
    rejected: "Your seller account was not approved.",
    suspended: "Your seller account is suspended. You cannot sell for now.",
};

export const setSellerStatus = async (
    id: string,
    status: SellerDecision,
    adminId: string
) => {
    const _id = new ObjectId(id);
    const db = await connectDb();

    // Did this seller send an application? Then decide that one, so the
    // application and the account always say the same.
    if (status !== "suspended") {
        const application = await db
            .collection("sellerApplications")
            .findOne({ userId: _id, status: "pending" });
        if (application) {
            return decideApplication(String(application._id), status, adminId);
        }
    }

    const seller = await db
        .collection("users")
        .findOneAndUpdate(
            { _id, role: "seller", sellerStatus: { $in: allowedFrom[status] } },
            { $set: { sellerStatus: status, updatedAt: new Date() } },
            { returnDocument: "after" }
        );
    if (!seller) {
        throw new AppError(409, `This seller cannot be ${status} right now`);
    }

    // Remember the first approval. The end of a suspension is not a new one.
    if (status === "approved") {
        await db
            .collection("users")
            .updateOne(
                { _id, sellerApprovedAt: null },
                { $set: { sellerApprovedAt: new Date() } }
            );
    }

    await notify(_id, sellerMessages[status]);
    return seller;
};

// ---------- My own account ----------

export const getMe = async (id: string) => {
    const db = await connectDb();
    return db
        .collection("users")
        .findOne({ _id: new ObjectId(id) }, { projection: { wishlist: 0 } });
};

export const updateMe = async (id: string, data: UpdateMe) => {
    const _id = new ObjectId(id);
    const { businessName, businessDescription, ...personal } = data;
    const db = await connectDb();
    const users = db.collection("users");

    await users.updateOne(
        { _id },
        { $set: { ...personal, updatedAt: new Date() } }
    );

    // Only sellers have a business. "role: seller" makes sure of that.
    if (businessName !== undefined && businessDescription !== undefined) {
        await users.updateOne(
            { _id, role: "seller" },
            { $set: { businessName, businessDescription } }
        );
    }
    return getMe(id);
};

// The saved listings, newest saved first. Rejected and removed ones are left out.
export const getWishlist = async (id: string) => {
    const db = await connectDb();

    return db
        .collection("users")
        .aggregate([
            { $match: { _id: new ObjectId(id) } },
            // One row for each saved id. "place" remembers its position.
            { $unwind: { path: "$wishlist", includeArrayIndex: "place" } },
            {
                $lookup: {
                    from: "listings",
                    localField: "wishlist",
                    foreignField: "_id",
                    as: "listing",
                    pipeline: [{ $match: { status: { $in: ["active", "sold"] } } }],
                },
            },
            { $unwind: "$listing" },
            { $sort: { place: -1 } },
            { $replaceRoot: { newRoot: "$listing" } },
            ...joinOne("categories", "categoryId", "category", ["name"]),
            {
                $project: {
                    title: 1,
                    description: 1,
                    images: 1,
                    price: 1,
                    condition: 1,
                    location: 1,
                    status: 1,
                    category: 1,
                },
            },
        ])
        .toArray();
};

export const addToWishlist = async (id: string, listingId: string) => {
    const _id = new ObjectId(listingId);
    const db = await connectDb();

    const listing = await db
        .collection("listings")
        .findOne({ _id, status: "active" });
    if (!listing) throw new AppError(404, "This listing is not for sale any more");

    // $addToSet does nothing if the listing is already saved.
    await db
        .collection("users")
        .updateOne({ _id: new ObjectId(id) }, { $addToSet: { wishlist: _id } });
};

export const removeFromWishlist = async (id: string, listingId: string) => {
    const db = await connectDb();
    await db
        .collection<{ wishlist: ObjectId[] }>("users")
        .updateOne(
            { _id: new ObjectId(id) },
            { $pull: { wishlist: new ObjectId(listingId) } }
        );
};
