import { Router, urlencoded } from "express";
import { adminOnly } from "../../middleware/adminOnly.ts";
import { canBuy } from "../../middleware/canBuy.ts";
import { sellerOnly } from "../../middleware/sellerOnly.ts";
import { verifyToken } from "../../middleware/verifyToken.ts";
import {
    getAllPayments,
    getMyIncome,
    getMyPayments,
    paymentCancel,
    paymentFail,
    paymentNotification,
    paymentSuccess,
    startCheckout,
} from "./payment.controller.ts";

export const paymentRoutes = Router();

// Buyers and sellers: start to pay for an item
paymentRoutes.post("/checkout", canBuy, startCheckout);

// SSLCommerz. It sends its data like an HTML form, and urlencoded() reads that.
// There is no login here, so the service checks every payment with SSLCommerz.
const readForm = urlencoded({ extended: false });
paymentRoutes.post("/success", readForm, paymentSuccess);
paymentRoutes.post("/fail", readForm, paymentFail);
paymentRoutes.post("/cancel", readForm, paymentCancel);
paymentRoutes.post("/ipn", readForm, paymentNotification);

// Everyone who is logged in: what they paid
paymentRoutes.get("/mine", verifyToken, getMyPayments);

// Approved sellers: what they were paid
paymentRoutes.get("/income", sellerOnly, getMyIncome);

// Admin only
paymentRoutes.get("/all", adminOnly, getAllPayments);
