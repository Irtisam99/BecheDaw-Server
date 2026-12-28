import { z } from "zod";
import { pageQuery } from "../../utils/schemas.ts";

export const listOrdersSchema = pageQuery.extend({
    status: z
        .enum([
            "pending",
            "confirmed",
            "shipped",
            "delivered",
            "cancelled",
            "refunded",
        ])
        .optional(),
    paymentStatus: z.enum(["unpaid", "paid", "failed", "refunded"]).optional(),
    refund: z.literal("requested").optional(), // only orders waiting for a refund
    from: z.iso.date("Choose a valid date").optional(), // like 2026-12-28
    to: z.iso.date("Choose a valid date").optional(),
});

export const refundSchema = z.object({
    decision: z.enum(["approved", "rejected"], "Choose approved or rejected"),
});

export type ListOrders = z.infer<typeof listOrdersSchema>;
export type RefundDecision = z.infer<typeof refundSchema>["decision"];
