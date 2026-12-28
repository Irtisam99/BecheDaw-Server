import { Router } from "express";
import { adminOnly } from "../../middleware/adminOnly.ts";
import { canApply } from "../../middleware/canApply.ts";
import {
    createApplication,
    decideApplication,
    getApplications,
    getMyApplication,
} from "./sellerApplication.controller.ts";

export const sellerApplicationRoutes = Router();

// Buyers who want to sell, and new sellers who wait for the approval
sellerApplicationRoutes.get("/mine", canApply, getMyApplication);
sellerApplicationRoutes.post("/", canApply, createApplication);

// Admin only
sellerApplicationRoutes.get("/", adminOnly, getApplications);
sellerApplicationRoutes.patch("/:id", adminOnly, decideApplication);
