import { Router } from "express";
import { adminOnly } from "../../middleware/adminOnly.ts";
import { verifyToken } from "../../middleware/verifyToken.ts";
import {
    createReview,
    deleteReview,
    getAllReviews,
    getMyReviews,
    getTestimonials,
} from "./review.controller.ts";

export const reviewRoutes = Router();

// Everyone
reviewRoutes.get("/testimonials", getTestimonials);

// Everyone who is logged in, for their own orders
reviewRoutes.get("/mine", verifyToken, getMyReviews);
reviewRoutes.post("/", verifyToken, createReview);

// Admin only
reviewRoutes.get("/all", adminOnly, getAllReviews);
reviewRoutes.delete("/:id", adminOnly, deleteReview);
