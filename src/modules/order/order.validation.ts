import { z } from "zod";
import { pageQuery } from "../../utils/schemas.ts";

const statusSchema = z.enum([
    "pending",
    "confirmed",
    "shipped",
    "delivered",
    "cancelled",
    "refunded",
]);

export const listOrdersSchema = pageQuery.extend({
    status: statusSchema.optional(),
    paymentStatus: z.enum(["unpaid", "paid", "failed", "refunded"]).optional(),
    refund: z.literal("requested").optional(), // only orders waiting for a refund
    from: z.iso.date("Choose a valid date").optional(), // like 2026-12-28
    to: z.iso.date("Choose a valid date").optional(),
});

export const refundSchema = z.object({
    decision: z.enum(["approved", "rejected"], "Choose approved or rejected"),
});

export const myOrdersSchema = pageQuery.extend({
    status: statusSchema.optional(),
    toReview: z.literal("true").optional(), // only delivered, without a review
    refund: z.literal("requested").optional(), // only with a refund request
});

export const saleStatusSchema = z.object({
    status: z.enum(["shipped", "delivered"], "Choose shipped or delivered"),
});

export const refundRequestSchema = z.object({
    reason: z
        .string("Tell us what is wrong")
        .trim()
        .min(10, "Use at least 10 letters")
        .max(500, "Use 500 letters or fewer"),
});

export type ListOrders = z.infer<typeof listOrdersSchema>;
export type RefundDecision = z.infer<typeof refundSchema>["decision"];
export type MyOrders = z.infer<typeof myOrdersSchema>;
export type SaleStatus = z.infer<typeof saleStatusSchema>["status"];
