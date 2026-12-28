import { Router } from "express";
import { adminOnly } from "../../middleware/adminOnly.ts";
import {
    decideApplication,
    getApplications,
} from "./sellerApplication.controller.ts";

export const sellerApplicationRoutes = Router();

// Admin only
sellerApplicationRoutes.get("/", adminOnly, getApplications);
sellerApplicationRoutes.patch("/:id", adminOnly, decideApplication);
