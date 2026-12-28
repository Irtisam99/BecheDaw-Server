import { ObjectId } from "mongodb";
import { connectDb } from "../../config/db.ts";
import { joinOne } from "../../utils/query.ts";
import { getWishlist } from "../user/user.service.ts";
import {
    countBy,
    getLastMonths,
    groupByMonth,
    startOfMonth,
    sumOf,
} from "./stats.helpers.ts";

// Everything on the website, for the admin
export const getAdminStats = async () => {
    const db = await connectDb();
    const users = db.collection("users");
    const listings = db.collection("listings");
    const orders = db.collection("orders");
    const payments = db.collection("payments");
    const applications = db.collection("sellerApplications");

    const months = getLastMonths();
    const since = startOfMonth(months[0]!);

    const [
        roles,
        sellerStatuses,
        listingStatuses,
        totalOrders,
        refundRequests,
        applicationStatuses,
        revenue,
        monthlyListings,
        monthlyOrders,
        monthlyRevenue,
        monthlyApprovals,
        popularCategories,
        topSellers,
    ] = await Promise.all([
        countBy(users, "role"),
        countBy(users, "sellerStatus", { role: "seller" }),
        countBy(listings, "status", { status: { $ne: "removed" } }),
        orders.countDocuments(),
        orders.countDocuments({ refundStatus: "requested", paymentStatus: "paid" }),
        countBy(applications, "status"),
        payments
            .aggregate([
                { $match: { status: "paid" } },
                { $group: { _id: null, total: { $sum: "$amount" } } },
            ])
            .toArray(),
        groupByMonth(listings, since),
        groupByMonth(orders, since),
        groupByMonth(payments, since, "createdAt", { status: "paid" }),
        // Every new seller, also the ones who did not send an application
        groupByMonth(users, since, "sellerApprovedAt"),
        // The 5 categories with the most listings
        listings
            .aggregate([
                { $group: { _id: "$categoryId", count: { $sum: 1 } } },
                { $sort: { count: -1, _id: 1 } },
                { $limit: 5 },
                ...joinOne("categories", "_id", "category", ["name"]),
                { $project: { name: "$category.name", count: 1 } },
            ])
            .toArray(),
        // The 5 sellers who earned the most
        orders
            .aggregate([
                { $match: { paymentStatus: "paid", status: { $ne: "cancelled" } } },
                {
                    $group: {
                        _id: "$sellerId",
                        orders: { $sum: 1 },
                        revenue: { $sum: "$amount" },
                    },
                },
                { $sort: { revenue: -1, _id: 1 } },
                { $limit: 5 },
                ...joinOne("users", "_id", "seller", ["name", "profileImage"]),
                {
                    $lookup: {
                        from: "listings",
                        localField: "_id",
                        foreignField: "sellerId",
                        as: "listings",
                        pipeline: [{ $project: { _id: 1 } }],
                    },
                },
                {
                    $project: {
                        name: "$seller.name",
                        profileImage: "$seller.profileImage",
                        orders: 1,
                        revenue: 1,
                        listings: { $size: "$listings" },
                    },
                },
            ])
            .toArray(),
    ]);

    return {
        totals: {
            users: roles.user ?? 0,
            sellers: roles.seller ?? 0,
            listings: sumOf(listingStatuses),
            orders: totalOrders,
            revenue: revenue[0]?.total ?? 0,
        },
        sellerStatuses,
        listingStatuses,
        applicationStatuses,
        // Things that need the admin
        waiting: {
            sellers: sellerStatuses.pending ?? 0,
            applications: applicationStatuses.pending ?? 0,
            listings: listingStatuses.pending ?? 0,
            refunds: refundRequests,
        },
        // A month with nothing in it still needs a 0 for the chart.
        monthly: months.map((month) => ({
            month,
            listings: monthlyListings.get(month)?.count ?? 0,
            orders: monthlyOrders.get(month)?.count ?? 0,
            revenue: monthlyRevenue.get(month)?.amount ?? 0,
            approvals: monthlyApprovals.get(month)?.count ?? 0,
        })),
        popularCategories,
        topSellers,
    };
};

// One seller's shop: listings, orders, money and rating
export const getSellerStats = async (id: string) => {
    const sellerId = new ObjectId(id);
    const db = await connectDb();
    const listings = db.collection("listings");
    const orders = db.collection("orders");

    const months = getLastMonths();
    const since = startOfMonth(months[0]!);
    const isMine = { sellerId, status: { $ne: "removed" } };
    // "cancelled" and paid: the money came too late, so the buyer gets it back.
    const isPaid = {
        sellerId,
        paymentStatus: "paid",
        status: { $ne: "cancelled" },
    };

    const [
        listingStatuses,
        orderStatuses,
        toShip,
        refundRequests,
        sales,
        monthlyOrders,
        monthlySales,
        rating,
        popularListings,
        recentOrders,
    ] = await Promise.all([
        countBy(listings, "status", isMine),
        countBy(orders, "status", { sellerId }),
        // Paid, but not sent yet
        orders.countDocuments({
            ...isPaid,
            status: "confirmed",
            refundStatus: { $ne: "requested" },
        }),
        orders.countDocuments({ ...isPaid, refundStatus: "requested" }),
        orders
            .aggregate([
                { $match: isPaid },
                { $group: { _id: null, total: { $sum: "$amount" } } },
            ])
            .toArray(),
        groupByMonth(orders, since, "createdAt", { sellerId }),
        groupByMonth(orders, since, "createdAt", isPaid),
        db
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
            .toArray(),
        // The 4 listings that people open the most
        listings
            .find({ sellerId, status: "active" })
            .project({ title: 1, images: 1, price: 1, views: 1 })
            .sort({ views: -1, _id: -1 })
            .limit(4)
            .toArray(),
        orders
            .aggregate([
                { $match: { sellerId } },
                { $sort: { createdAt: -1, _id: -1 } },
                { $limit: 5 },
                ...joinOne("users", "buyerId", "buyer", ["name"]),
                ...joinOne("listings", "listingId", "listing", ["title", "images"]),
            ])
            .toArray(),
    ]);

    return {
        listingStatuses,
        orderStatuses,
        totals: {
            listings: sumOf(listingStatuses),
            orders: sumOf(orderStatuses),
            revenue: sales[0]?.total ?? 0,
        },
        // Things that need the seller
        waiting: {
            toShip,
            refunds: refundRequests,
            rejected: listingStatuses.rejected ?? 0,
        },
        rating: { average: rating[0]?.average ?? 0, count: rating[0]?.count ?? 0 },
        monthly: months.map((month) => ({
            month,
            orders: monthlyOrders.get(month)?.count ?? 0,
            revenue: monthlySales.get(month)?.amount ?? 0,
        })),
        popularListings,
        recentOrders,
    };
};

// What one buyer bought, spent and wrote
export const getBuyerStats = async (id: string) => {
    const buyerId = new ObjectId(id);
    const db = await connectDb();
    const orders = db.collection("orders");
    const reviews = db.collection("reviews");

    const months = getLastMonths();
    const since = startOfMonth(months[0]!);
    const isPaid = { buyerId, paymentStatus: "paid" };

    const [
        orderStatuses,
        spent,
        monthlySpent,
        toReview,
        reviewCount,
        recentReviews,
        recentOrders,
        wishlist,
    ] = await Promise.all([
        countBy(orders, "status", { buyerId }),
        orders
            .aggregate([
                { $match: isPaid },
                { $group: { _id: null, total: { $sum: "$amount" } } },
            ])
            .toArray(),
        groupByMonth(orders, since, "createdAt", isPaid),
        // Delivered orders that have no review yet
        orders
            .aggregate([
                { $match: { buyerId, status: "delivered" } },
                ...joinOne("reviews", "_id", "review", ["rating"]),
                { $match: { review: { $exists: false } } },
                { $count: "total" },
            ])
            .toArray(),
        reviews.countDocuments({ reviewerId: buyerId }),
        reviews
            .aggregate([
                { $match: { reviewerId: buyerId } },
                { $sort: { createdAt: -1, _id: -1 } },
                { $limit: 3 },
                ...joinOne("listings", "listingId", "listing", ["title", "images"]),
            ])
            .toArray(),
        orders
            .aggregate([
                { $match: { buyerId } },
                { $sort: { createdAt: -1, _id: -1 } },
                { $limit: 5 },
                ...joinOne("users", "sellerId", "seller", ["name"]),
                ...joinOne("listings", "listingId", "listing", ["title", "images"]),
                ...joinOne("reviews", "_id", "review", ["rating"]),
            ])
            .toArray(),
        getWishlist(id),
    ]);

    return {
        totals: {
            orders: sumOf(orderStatuses),
            spent: spent[0]?.total ?? 0,
            wishlist: wishlist.length,
            reviews: reviewCount,
        },
        // Things the buyer can do now
        waiting: {
            onTheWay: orderStatuses.shipped ?? 0,
            toReview: toReview[0]?.total ?? 0,
        },
        monthly: months.map((month) => ({
            month,
            spent: monthlySpent.get(month)?.amount ?? 0,
        })),
        recentOrders,
        recentReviews,
    };
};
