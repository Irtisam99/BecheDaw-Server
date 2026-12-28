import { z } from "zod";
import { MAX_PRICE, MIN_PRICE } from "../../config/prices.ts";
import { idSchema, imageSchema, pageQuery } from "../../utils/schemas.ts";

const conditions = z.enum(
    ["new", "like-new", "used", "refurbished"],
    "Choose a condition"
);
const price = z.coerce.number().int().min(0).optional().catch(undefined);

// The filters of the browse page. They are in the page address, and people can
// type anything there. ".catch" ignores a wrong value instead of an error.
export const browseListingsSchema = z.object({
    search: z.string().trim().max(100).catch(""),
    location: z.string().trim().max(80).catch(""),
    category: idSchema.optional().catch(undefined),
    // "used,like-new" becomes ["used", "like-new"]
    condition: z
        .string()
        .transform((text) => text.split(","))
        .pipe(z.array(conditions))
        .catch([]),
    minPrice: price,
    maxPrice: price,
    sort: z
        .enum(["newest", "price-low", "price-high", "views"])
        .catch("newest"),
    page: z.coerce.number().int().min(1).max(1000).catch(1),
});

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

export const myListingsSchema = pageQuery.extend({
    status: z.enum(["pending", "active", "rejected", "sold"]).optional(),
});

// Creating and editing use the same form, so they have the same rules.
// status, views and sellerId are not here: a seller must not choose them.
export const saveListingSchema = z.object(
    {
        title: z
            .string("Enter a title")
            .trim()
            .min(5, "Use at least 5 letters for the title")
            .max(80, "Use 80 letters or fewer for the title"),
        description: z
            .string("Enter a description")
            .trim()
            .min(20, "Use at least 20 letters for the description")
            .max(2000, "Use 2000 letters or fewer for the description"),
        categoryId: idSchema,
        condition: conditions,
        price: z
            .number("Enter a price")
            .int("Use a price without decimals")
            .min(MIN_PRICE, "The lowest price is ৳10")
            .max(MAX_PRICE, "The highest price is ৳5,00,000"),
        location: z
            .string("Enter a location")
            .trim()
            .min(3, "Enter an area and a city")
            .max(80, "Use 80 letters or fewer for the location"),
        images: z
            .array(imageSchema)
            .min(1, "Add at least 1 photo")
            .max(5, "Add 5 photos or fewer"),
    },
    "Send the listing details"
);

export type BrowseListings = z.infer<typeof browseListingsSchema>;
export type ListListings = z.infer<typeof listListingsSchema>;
export type ListingDecision = z.infer<typeof listingStatusSchema>["status"];
export type MyListings = z.infer<typeof myListingsSchema>;
export type SaveListing = z.infer<typeof saveListingSchema>;
