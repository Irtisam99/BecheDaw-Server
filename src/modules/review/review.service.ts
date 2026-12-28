import { MongoServerError, ObjectId } from "mongodb";
import { connectDb } from "../../config/db.ts";
import { AppError } from "../../utils/AppError.ts";
import { notify } from "../../utils/notify.ts";
import { joinOne, paginate, searchIn } from "../../utils/query.ts";
import type { CreateReview, ListReviews } from "./review.validation.ts";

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

// The reviews one person wrote
export const getMyReviews = async (reviewerId: string, page: number) => {
    const db = await connectDb();

    return paginate(
        db.collection("reviews"),
        [
            { $match: { reviewerId: new ObjectId(reviewerId) } },
            { $sort: { createdAt: -1, _id: -1 } },
            ...joinOne("users", "sellerId", "seller", ["name", "businessName"]),
            ...joinOne("listings", "listingId", "listing", ["title", "images"]),
        ],
        page
    );
};

export const createReview = async (reviewerId: string, data: CreateReview) => {
    const orderId = new ObjectId(data.orderId);
    const db = await connectDb();

    // Only the buyer can review, and only after the order arrived.
    const order = await db.collection("orders").findOne({
        _id: orderId,
        buyerId: new ObjectId(reviewerId),
        status: "delivered",
    });
    if (!order) throw new AppError(409, "You can review an order after it arrives");

    // The review gets the same _id as its order. MongoDB never saves the same
    // _id twice, so one order can never have two reviews.
    const review = {
        _id: orderId,
        orderId,
        reviewerId: order.buyerId,
        sellerId: order.sellerId,
        listingId: order.listingId,
        rating: data.rating,
        comment: data.comment,
        createdAt: new Date(),
    };
    try {
        await db.collection("reviews").insertOne(review);
    } catch (error) {
        // 11000 is MongoDB's code for "this already exists".
        if (error instanceof MongoServerError && error.code === 11000) {
            throw new AppError(409, "You already reviewed this order");
        }
        throw error;
    }

    await notify(order.sellerId, `You got a new review with ${data.rating} of 5 stars.`);
    return review;
};
