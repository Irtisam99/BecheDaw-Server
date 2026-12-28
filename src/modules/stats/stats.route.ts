import { Router } from "express";
import { adminOnly } from "../../middleware/adminOnly.ts";
import { buyerOnly } from "../../middleware/buyerOnly.ts";
import { sellerOnly } from "../../middleware/sellerOnly.ts";
import {
    getAdminStats,
    getBuyerStats,
    getSellerStats,
} from "./stats.controller.ts";

export const statsRoutes = Router();

// One route for the overview page of each dashboard
statsRoutes.get("/admin", adminOnly, getAdminStats);
statsRoutes.get("/seller", sellerOnly, getSellerStats);
statsRoutes.get("/buyer", buyerOnly, getBuyerStats);
