import { Router } from "express";
import { adminOnly } from "../../middleware/adminOnly.ts";
import { buyerOnly } from "../../middleware/buyerOnly.ts";
import {
    createApplication,
    decideApplication,
    getApplications,
    getMyApplication,
} from "./sellerApplication.controller.ts";

export const sellerApplicationRoutes = Router();

// Buyers who want to sell
sellerApplicationRoutes.get("/mine", buyerOnly, getMyApplication);
sellerApplicationRoutes.post("/", buyerOnly, createApplication);

// Admin only
sellerApplicationRoutes.get("/", adminOnly, getApplications);
sellerApplicationRoutes.patch("/:id", adminOnly, decideApplication);
