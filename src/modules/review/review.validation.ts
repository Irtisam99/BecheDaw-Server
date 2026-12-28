import { z } from "zod";
import { pageQuery } from "../../utils/schemas.ts";

export const listReviewsSchema = pageQuery.extend({
    rating: z.coerce.number().int().min(1).max(5).optional(),
});

export type ListReviews = z.infer<typeof listReviewsSchema>;
