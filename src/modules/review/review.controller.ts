import type { RequestHandler } from "express";
import { idSchema, pageQuery } from "../../utils/schemas.ts";
import * as reviewService from "./review.service.ts";
import { createReviewSchema, listReviewsSchema } from "./review.validation.ts";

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

export const getMyReviews: RequestHandler = async (req, res) => {
    const { page } = pageQuery.parse(req.query);
    res.json(await reviewService.getMyReviews(req.user!.id, page));
};

export const createReview: RequestHandler = async (req, res) => {
    const data = createReviewSchema.parse(req.body);
    res.status(201).json(await reviewService.createReview(req.user!.id, data));
};
