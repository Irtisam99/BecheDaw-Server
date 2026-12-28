import { z } from "zod";
import { idSchema, pageQuery } from "../../utils/schemas.ts";

export const listReviewsSchema = pageQuery.extend({
    rating: z.coerce.number().int().min(1).max(5).optional(),
});

export const createReviewSchema = z.object({
    orderId: idSchema,
    rating: z
        .number("Choose 1 to 5 stars")
        .int()
        .min(1, "Choose 1 to 5 stars")
        .max(5, "Choose 1 to 5 stars"),
    comment: z
        .string("Write a few words")
        .trim()
        .min(5, "Use at least 5 letters")
        .max(500, "Use 500 letters or fewer"),
});

export type ListReviews = z.infer<typeof listReviewsSchema>;
export type CreateReview = z.infer<typeof createReviewSchema>;
