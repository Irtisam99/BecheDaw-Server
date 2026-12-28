import { ObjectId } from "mongodb";
import { connectDb } from "../../config/db.ts";
import { AppError } from "../../utils/AppError.ts";
import { joinOne, paginate, searchIn } from "../../utils/query.ts";
import type { ListReviews } from "./review.validation.ts";

// For the homepage: the newest good reviews (4 or 5 stars) that have a text
export const getTestimonials = async () => {
    const db = await connectDb();

    return db
        .collection("reviews")
        .aggregate([
            { $match: { rating: { $gte: 4 }, comment: { $nin: ["", null] } } },
            { $sort: { createdAt: -1, _id: -1 } },
            { $limit: 9 },
            ...joinOne("users", "reviewerId", "reviewer", [
                "name",
                "profileImage",
            ]),
            ...joinOne("listings", "listingId", "listing", ["title"]),
            { $project: { rating: 1, comment: 1, reviewer: 1, listing: 1 } },
        ])
        .toArray();
};

// Every review, for the admin
export const getAllReviews = async (query: ListReviews) => {
    const { rating, search, page } = query;
    const db = await connectDb();

    return paginate(
        db.collection("reviews"),
        [
            { $match: rating ? { rating } : {} },
            ...joinOne("users", "reviewerId", "reviewer", [
                "name",
                "profileImage",
            ]),
            ...joinOne("users", "sellerId", "seller", ["name"]),
            ...joinOne("listings", "listingId", "listing", ["title"]),
            {
                $match: searchIn(
                    ["comment", "reviewer.name", "seller.name", "listing.title"],
                    search
                ),
            },
            { $sort: { createdAt: -1, _id: -1 } },
        ],
        page
    );
};

export const deleteReview = async (id: string) => {
    const db = await connectDb();
    const result = await db
        .collection("reviews")
        .deleteOne({ _id: new ObjectId(id) });
    if (result.deletedCount === 0) throw new AppError(404, "Review not found");
};
