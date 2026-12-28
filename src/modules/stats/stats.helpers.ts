import type { Collection, Document } from "mongodb";

// Small helpers that all three dashboards use.

const HOURS_6 = 6 * 60 * 60 * 1000; // Bangladesh is 6 hours ahead of UTC

// The last 6 months, like ["2026-07", ..., "2026-12"]
export const getLastMonths = () => {
    const now = new Date(Date.now() + HOURS_6);
    return [5, 4, 3, 2, 1, 0].map((monthsAgo) =>
        new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo))
            .toISOString()
            .slice(0, 7)
    );
};

// How many documents each status has, like { pending: 3, active: 12 }
export const countBy = async (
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
export const groupByMonth = async (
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

// The first moment of a month like "2026-07", in Bangladesh time
export const startOfMonth = (month: string) =>
    new Date(`${month}-01T00:00:00+06:00`);

// { active: 3, sold: 2 } -> 5
export const sumOf = (counts: Record<string, number>) =>
    Object.values(counts).reduce((sum, count) => sum + count, 0);
