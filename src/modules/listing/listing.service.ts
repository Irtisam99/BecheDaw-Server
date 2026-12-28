import { ObjectId, type Sort } from "mongodb";
import { connectDb } from "../../config/db.ts";
import { AppError } from "../../utils/AppError.ts";
import { notify } from "../../utils/notify.ts";
import { joinOne, paginate, searchIn } from "../../utils/query.ts";
import type { ListingDecision, ListListings } from "./listing.validation.ts";

// "_id" at the end keeps the order steady when two listings are equal.
const sortOptions: Record<ListListings["sort"], Sort> = {
    newest: { createdAt: -1, _id: -1 },
    oldest: { createdAt: 1, _id: 1 },
    "price-low": { price: 1, _id: 1 },
    "price-high": { price: -1, _id: -1 },
    views: { views: -1, _id: -1 },
};

// For the homepage: active listings that the admin has featured.
// Listings of banned or suspended sellers are left out.
export const getFeaturedListings = async () => {
    const db = await connectDb();

    return db
        .collection("listings")
        .aggregate([
            { $match: { status: "active", isFeatured: true } },
            { $sort: { updatedAt: -1, _id: -1 } },
            ...joinOne("users", "sellerId", "seller", [
                "sellerStatus",
                "isBanned",
            ]),
            {
                $match: {
                    "seller.sellerStatus": "approved",
                    "seller.isBanned": { $ne: true },
                },
            },
            { $limit: 12 },
            ...joinOne("categories", "categoryId", "category", ["name"]),
            // Send only what a listing card shows.
            {
                $project: {
                    title: 1,
                    description: 1,
                    images: 1,
                    price: 1,
                    condition: 1,
                    location: 1,
                    category: 1,
                },
            },
        ])
        .toArray();
};

// Every listing on the website, for the admin
export const getAllListings = async (query: ListListings) => {
    const { status, categoryId, sort, search, page } = query;
    const db = await connectDb();

    return paginate(
        db.collection("listings"),
        [
            {
                $match: {
                    ...(status && { status }),
                    ...(categoryId && { categoryId: new ObjectId(categoryId) }),
                    ...searchIn(["title", "description", "location"], search),
                },
            },
            { $sort: sortOptions[sort] },
            ...joinOne("users", "sellerId", "seller", ["name", "email"]),
            ...joinOne("categories", "categoryId", "category", ["name"]),
        ],
        page
    );
};

// Which status a listing must have now, before we can give the new one.
// A sold listing can't change any more.
const allowedFrom: Record<ListingDecision, string[]> = {
    active: ["pending", "rejected"],
    rejected: ["pending", "active"],
};

export const setListingStatus = async (id: string, status: ListingDecision) => {
    const db = await connectDb();

    const listing = await db.collection("listings").findOneAndUpdate(
        { _id: new ObjectId(id), status: { $in: allowedFrom[status] } },
        {
            $set: {
                status,
                updatedAt: new Date(),
                // A rejected listing must also leave the featured section.
                ...(status === "rejected" && { isFeatured: false }),
            },
        },
        { returnDocument: "after" }
    );
    if (!listing) throw new AppError(409, "This listing cannot be changed now");

    await notify(
        listing.sellerId,
        status === "active"
            ? `Your listing "${listing.title}" is approved and live.`
            : `Your listing "${listing.title}" was rejected.`
    );
    return listing;
};

export const setFeatured = async (id: string, isFeatured: boolean) => {
    const db = await connectDb();

    const listing = await db
        .collection("listings")
        .findOneAndUpdate(
            { _id: new ObjectId(id), status: "active" },
            { $set: { isFeatured, updatedAt: new Date() } },
            { returnDocument: "after" }
        );
    if (!listing) {
        throw new AppError(409, "Only an active listing can be featured");
    }
    return listing;
};

export const deleteListing = async (id: string) => {
    const _id = new ObjectId(id);
    const db = await connectDb();

    // An order must always be able to show what was bought.
    const order = await db.collection("orders").findOne({ listingId: _id });
    if (order) {
        throw new AppError(
            409,
            "This listing has orders, so it cannot be removed. Reject it instead."
        );
    }

    const listing = await db.collection("listings").findOneAndDelete({ _id });
    if (!listing) throw new AppError(404, "Listing not found");
    await notify(
        listing.sellerId,
        `Your listing "${listing.title}" was removed by an admin.`
    );
};
