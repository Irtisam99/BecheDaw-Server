import { Router } from "express";
import { adminOnly } from "../../middleware/adminOnly.ts";
import { sellerOnly } from "../../middleware/sellerOnly.ts";
import { verifyToken } from "../../middleware/verifyToken.ts";
import {
    getAllPayments,
    getMyIncome,
    getMyPayments,
} from "./payment.controller.ts";

export const paymentRoutes = Router();

// Everyone who is logged in: what they paid
paymentRoutes.get("/mine", verifyToken, getMyPayments);

// Approved sellers: what they were paid
paymentRoutes.get("/income", sellerOnly, getMyIncome);

// Admin only
paymentRoutes.get("/all", adminOnly, getAllPayments);
