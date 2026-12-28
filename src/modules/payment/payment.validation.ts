import { z } from "zod";
import { pageQuery } from "../../utils/schemas.ts";

export const listPaymentsSchema = pageQuery.extend({
    status: z.enum(["pending", "paid", "failed", "refunded"]).optional(),
});

export const myPaymentsSchema = pageQuery;

export type ListPayments = z.infer<typeof listPaymentsSchema>;
export type MyPayments = z.infer<typeof myPaymentsSchema>;
