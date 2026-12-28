import { z } from "zod";
import { idSchema, pageQuery } from "../../utils/schemas.ts";

export const listListingsSchema = pageQuery.extend({
    status: z.enum(["pending", "active", "rejected", "sold"]).optional(),
    categoryId: idSchema.optional(),
    sort: z
        .enum(["newest", "oldest", "price-low", "price-high", "views"])
        .default("newest"),
});

export const listingStatusSchema = z.object({
    status: z.enum(["active", "rejected"], "Choose active or rejected"),
});

export const featuredSchema = z.object({
    isFeatured: z.boolean("isFeatured must be true or false"),
});

export type ListListings = z.infer<typeof listListingsSchema>;
export type ListingDecision = z.infer<typeof listingStatusSchema>["status"];
