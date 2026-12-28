import { Router } from "express";
import { adminOnly } from "../../middleware/adminOnly.ts";
import { getAllPayments } from "./payment.controller.ts";

export const paymentRoutes = Router();

// Admin only
paymentRoutes.get("/all", adminOnly, getAllPayments);
