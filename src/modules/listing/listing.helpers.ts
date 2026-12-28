import type { Document } from "mongodb";
import { joinOne } from "../../utils/query.ts";

// The first steps of every pipeline that visitors can see.
// It keeps listings that an admin approved, from sellers who may sell.
// So the listings of a banned or suspended seller disappear at once.
export const visibleListings = (statuses = ["active"]): Document[] => [
    { $match: { status: { $in: statuses } } },
    ...joinOne("users", "sellerId", "seller", ["sellerStatus", "isBanned"]),
    {
        $match: {
            "seller.sellerStatus": "approved",
            "seller.isBanned": { $ne: true },
        },
    },
];

// Only what a listing card shows, so the answer stays small
export const cardFields: Document = {
    title: 1,
    description: 1,
    images: 1,
    price: 1,
    condition: 1,
    location: 1,
    category: 1,
};
