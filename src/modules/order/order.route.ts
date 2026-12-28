import { Router } from "express";
import { adminOnly } from "../../middleware/adminOnly.ts";
import { sellerOnly } from "../../middleware/sellerOnly.ts";
import { verifyToken } from "../../middleware/verifyToken.ts";
import {
    cancelOrder,
    decideRefund,
    getAllOrders,
    getMyOrder,
    getMyOrders,
    getMySales,
    markReceived,
    requestRefund,
    setSaleStatus,
} from "./order.controller.ts";

export const orderRoutes = Router();

// Everyone who is logged in, for what they bought (a seller can buy too)
orderRoutes.get("/mine", verifyToken, getMyOrders);
orderRoutes.get("/mine/:id", verifyToken, getMyOrder);
orderRoutes.patch("/mine/:id/received", verifyToken, markReceived);
orderRoutes.patch("/mine/:id/cancel", verifyToken, cancelOrder);
orderRoutes.patch("/mine/:id/refund", verifyToken, requestRefund);

// Approved sellers, for what they sold
orderRoutes.get("/sales", sellerOnly, getMySales);
orderRoutes.patch("/sales/:id/status", sellerOnly, setSaleStatus);

// Admin only
orderRoutes.get("/all", adminOnly, getAllOrders);
orderRoutes.patch("/:id/refund", adminOnly, decideRefund);
