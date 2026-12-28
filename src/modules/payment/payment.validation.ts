import { z } from "zod";
import { idSchema, pageQuery, phoneSchema } from "../../utils/schemas.ts";

export const listPaymentsSchema = pageQuery.extend({
    status: z.enum(["pending", "paid", "failed", "refunded"]).optional(),
});

export const myPaymentsSchema = pageQuery;

// What the checkout page sends. There is no price here on purpose.
export const checkoutSchema = z.object(
    {
        listingId: idSchema,
        name: z
            .string("Enter a name")
            .trim()
            .min(2, "Enter the name of the person who gets the parcel")
            .max(60, "Use 60 letters or fewer"),
        phone: phoneSchema,
        address: z
            .string("Enter an address")
            .trim()
            .min(10, "Enter the house, road, area and city")
            .max(200, "Use 200 letters or fewer"),
    },
    "Send the delivery details"
);

// What SSLCommerz sends back
export const gatewaySchema = z.object({
    tran_id: z.string().max(60),
    val_id: z.string().max(100).optional(),
});

export type Checkout = z.infer<typeof checkoutSchema>;
export type ListPayments = z.infer<typeof listPaymentsSchema>;
export type MyPayments = z.infer<typeof myPaymentsSchema>;
