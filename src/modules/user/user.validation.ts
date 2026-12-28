import { z } from "zod";
import { pageQuery } from "../../utils/schemas.ts";

export const listUsersSchema = pageQuery.extend({
    role: z.enum(["user", "seller"]).default("user"),
    sellerStatus: z
        .enum(["pending", "approved", "rejected", "suspended"])
        .optional(),
});

export const banSchema = z.object({
    isBanned: z.boolean("isBanned must be true or false"),
});

export const sellerStatusSchema = z.object({
    status: z.enum(["approved", "rejected", "suspended"], "Choose a valid status"),
});

export type ListUsers = z.infer<typeof listUsersSchema>;
export type SellerDecision = z.infer<typeof sellerStatusSchema>["status"];
