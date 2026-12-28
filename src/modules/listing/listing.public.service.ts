import { type Document, ObjectId } from "mongodb";
import { connectDb } from "../../config/db.ts";
import { AppError } from "../../utils/AppError.ts";
import { joinOne, paginate, searchIn } from "../../utils/query.ts";
import { cardFields, visibleListings } from "./listing.helpers.ts";
import { sortOptions } from "./listing.service.ts";
import type { BrowseListings } from "./listing.validation.ts";

// What visitors can do. No login needed for anything in this file.

const joinCategory = joinOne("categories", "categoryId", "category", ["name"]);

// For the homepage: active listings that the admin has featured
export const getFeaturedListings = async () => {
    const db = await connectDb();

    return db
        .collection("listings")
        .aggregate([
            { $match: { isFeatured: true } },
            ...visibleListings(),
            { $sort: { updatedAt: -1, _id: -1 } },
            { $limit: 12 },
            ...joinCategory,
            { $project: cardFields },
        ])
        .toArray();
};

// Every word must be somewhere in the listing, but the words can be in
// different places. So "phone dhaka" finds a phone that is sold in Dhaka.
const searchWords = (search: string): Document => {
    const words = search.split(/\s+/).filter(Boolean);
    if (words.length === 0) return {};

    const fields = ["title", "description", "location", "category.name"];
    return { $and: words.map((word) => searchIn(fields, word)) };
};

export const browseListings = async (query: BrowseListings) => {
    const { search, category, condition, minPrice, maxPrice, sort, page } = query;
    const db = await connectDb();

    return paginate(
        db.collection("listings"),
        [
            {
                $match: {
                    ...(category && { categoryId: new ObjectId(category) }),
                    ...(condition.length > 0 && { condition: { $in: condition } }),
                    price: { $gte: minPrice ?? 0, $lte: maxPrice ?? Infinity },
                    ...searchIn(["location"], query.location),
                },
            },
            ...visibleListings(),
            ...joinCategory,
            { $match: searchWords(search) },
            { $sort: sortOptions[sort] },
            { $project: cardFields },
        ],
        page,
        12 // three or four cards in a row, so 12 always fills the rows
    );
};

// The average stars of one seller, and how many reviews they have
const getRating = async (sellerId: ObjectId) => {
    const db = await connectDb();
    const [rating] = await db
        .collection("reviews")
        .aggregate([
            { $match: { sellerId } },
            {
                $group: {
                    _id: null,
                    average: { $avg: "$rating" },
                    count: { $sum: 1 },
                },
            },
        ])
        .toArray();
    return { average: rating?.average ?? 0, count: rating?.count ?? 0 };
};

// Everything the listing page shows, in one answer
export const getListing = async (id: string) => {
    const _id = new ObjectId(id);
    const db = await connectDb();
    const listings = db.collection("listings");

    // A sold item can still be opened, for people who saved the link.
    const [listing] = await listings
        .aggregate([
            { $match: { _id } },
            ...visibleListings(["active", "sold"]),
            ...joinCategory,
            // No email and phone here: buyers get those after they pay.
            ...joinOne("users", "sellerId", "seller", [
                "name",
                "profileImage",
                "businessName",
                "businessDescription",
                "createdAt",
            ]),
            {
                $project: {
                    ...cardFields,
                    status: 1,
                    views: 1,
                    seller: 1,
                    createdAt: 1,
                },
            },
        ])
        .toArray();
    if (!listing) throw new AppError(404, "Listing not found");

    const sellerId: ObjectId = listing.seller._id;
    const [rating, listingCount, reviews, similar] = await Promise.all([
        getRating(sellerId),
        listings.countDocuments({ sellerId, status: "active" }),
        db
            .collection("reviews")
            .aggregate([
                { $match: { sellerId } },
                { $sort: { createdAt: -1, _id: -1 } },
                { $limit: 4 },
                ...joinOne("users", "reviewerId", "reviewer", [
                    "name",
                    "profileImage",
                ]),
                ...joinOne("listings", "listingId", "listing", ["title"]),
                {
                    $project: {
                        rating: 1,
                        comment: 1,
                        reviewer: 1,
                        listing: 1,
                        createdAt: 1,
                    },
                },
            ])
            .toArray(),
        listings
            .aggregate([
                {
                    $match: {
                        categoryId: listing.category?._id,
                        _id: { $ne: _id },
                    },
                },
                ...visibleListings(),
                { $sort: sortOptions.newest },
                { $limit: 8 },
                ...joinCategory,
                { $project: cardFields },
            ])
            .toArray(),
    ]);

    return {
        ...listing,
        seller: { ...listing.seller, rating, listingCount },
        reviews,
        similar,
    };
};

// One more person has opened this listing
export const countView = async (id: string) => {
    const db = await connectDb();
    await db
        .collection("listings")
        .updateOne({ _id: new ObjectId(id), status: "active" }, { $inc: { views: 1 } });
};
