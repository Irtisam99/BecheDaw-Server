import type { RequestHandler } from "express";
import { idSchema } from "../../utils/schemas.ts";
import * as reviewService from "./review.service.ts";
import { listReviewsSchema } from "./review.validation.ts";

export const getTestimonials: RequestHandler = async (req, res) => {
    res.json(await reviewService.getTestimonials());
};

export const getAllReviews: RequestHandler = async (req, res) => {
    const query = listReviewsSchema.parse(req.query);
    res.json(await reviewService.getAllReviews(query));
};

export const deleteReview: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    await reviewService.deleteReview(id);
    res.json({ message: "Review removed" });
};
