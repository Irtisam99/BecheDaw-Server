import type { Collection, Document } from "mongodb";
import { connectDb } from "../../config/db.ts";
import { joinOne } from "../../utils/query.ts";

const HOURS_6 = 6 * 60 * 60 * 1000; // Bangladesh is 6 hours ahead of UTC

// The last 6 months, like ["2026-07", ..., "2026-12"]
const getLastMonths = () => {
    const now = new Date(Date.now() + HOURS_6);
    return [5, 4, 3, 2, 1, 0].map((monthsAgo) =>
        new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo))
            .toISOString()
            .slice(0, 7)
    );
};

// How many documents each status has, like { pending: 3, active: 12 }
const countBy = async (
    collection: Collection,
    field: string,
    match: Document = {}
) => {
    const groups = await collection
        .aggregate([
            { $match: match },
            { $group: { _id: `$${field}`, count: { $sum: 1 } } },
        ])
        .toArray();
    const counts: Record<string, number> = {};
    for (const group of groups) counts[group._id] = group.count;
    return counts;
};

// For each month: how many documents, and how much money
const groupByMonth = async (
    collection: Collection,
    since: Date,
    dateField = "createdAt",
    match: Document = {}
) => {
    const groups = await collection
        .aggregate([
            { $match: { ...match, [dateField]: { $gte: since } } },
            {
                $group: {
                    _id: {
                        $dateToString: {
                            date: `$${dateField}`,
                            format: "%Y-%m",
                            timezone: "Asia/Dhaka",
                        },
                    },
                    count: { $sum: 1 },
                    amount: { $sum: "$amount" },
                },
            },
        ])
        .toArray();
    return new Map(groups.map((group) => [group._id, group]));
};

export const getAdminStats = async () => {
    const db = await connectDb();
    const users = db.collection("users");
    const listings = db.collection("listings");
    const orders = db.collection("orders");
    const payments = db.collection("payments");
    const applications = db.collection("sellerApplications");

    const months = getLastMonths();
    const since = new Date(`${months[0]}-01T00:00:00+06:00`);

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
        countBy(listings, "status"),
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
        groupByMonth(applications, since, "reviewedAt", { status: "approved" }),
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
                { $match: { paymentStatus: "paid" } },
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

    const pendingSellers = sellerStatuses.pending ?? 0;
    const approvedSellers = sellerStatuses.approved ?? 0;

    return {
        totals: {
            users: roles.user ?? 0,
            sellers: pendingSellers + approvedSellers,
            listings: Object.values(listingStatuses).reduce((a, b) => a + b, 0),
            orders: totalOrders,
            revenue: revenue[0]?.total ?? 0,
        },
        sellerStatuses,
        listingStatuses,
        applicationStatuses,
        // Things that need the admin
        waiting: {
            sellers: pendingSellers,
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
