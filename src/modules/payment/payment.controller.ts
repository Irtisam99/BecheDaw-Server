import type { RequestHandler } from "express";
import * as checkoutService from "./checkout.service.ts";
import * as paymentService from "./payment.service.ts";
import {
    checkoutSchema,
    gatewaySchema,
    listPaymentsSchema,
    myPaymentsSchema,
} from "./payment.validation.ts";

export const getAllPayments: RequestHandler = async (req, res) => {
    const query = listPaymentsSchema.parse(req.query);
    res.json(await paymentService.getAllPayments(query));
};

// What I paid as a buyer
export const getMyPayments: RequestHandler = async (req, res) => {
    const query = myPaymentsSchema.parse(req.query);
    res.json(await paymentService.getMyPayments("buyerId", req.user!.id, query));
};

// What buyers paid me as a seller
export const getMyIncome: RequestHandler = async (req, res) => {
    const query = myPaymentsSchema.parse(req.query);
    res.json(await paymentService.getMyPayments("sellerId", req.user!.id, query));
};

// ---------- Paying ----------

export const startCheckout: RequestHandler = async (req, res) => {
    const data = checkoutSchema.parse(req.body);
    res.json(await checkoutService.startCheckout(req.user!, data));
};

// After paying, SSLCommerz sends the buyer's browser to one of these three
// addresses. We save what happened, and then show our own result page.
const goBack = (
    work: (transactionId: string, validationId?: string) => Promise<unknown>
): RequestHandler => async (req, res) => {
    const resultPage = `${process.env.CLIENT_URL}/checkout/result`;
    try {
        const { tran_id, val_id } = gatewaySchema.parse(req.body);
        const orderId = await work(tran_id, val_id);
        // 303 means: open the next page in the normal way (GET).
        res.redirect(303, orderId ? `${resultPage}?order=${orderId}` : resultPage);
    } catch (error) {
        console.error("Payment callback:", error);
        res.redirect(303, resultPage);
    }
};

export const paymentSuccess = goBack((transactionId, validationId = "") =>
    checkoutService.finishPayment(transactionId, validationId)
);
export const paymentFail = goBack((transactionId) =>
    checkoutService.stopPayment(transactionId, "failed")
);
export const paymentCancel = goBack((transactionId) =>
    checkoutService.stopPayment(transactionId, "cancelled")
);

// SSLCommerz also calls this one itself. So the order is finished even if the
// buyer closes the browser too early.
export const paymentNotification: RequestHandler = async (req, res) => {
    const { tran_id, val_id } = gatewaySchema.parse(req.body);
    if (val_id) await checkoutService.finishPayment(tran_id, val_id);
    res.json({ message: "Received" });
};
