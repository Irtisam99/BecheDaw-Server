import { Router } from "express";
import { adminOnly } from "../../middleware/adminOnly.ts";
import { decideRefund, getAllOrders } from "./order.controller.ts";

export const orderRoutes = Router();

// Admin only
orderRoutes.get("/all", adminOnly, getAllOrders);
orderRoutes.patch("/:id/refund", adminOnly, decideRefund);
