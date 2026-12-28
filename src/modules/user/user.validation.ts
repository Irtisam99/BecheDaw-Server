import { z } from "zod";
import { imageSchema, pageQuery } from "../../utils/schemas.ts";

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

// What people can change about themselves. zod removes everything else, so
// nobody can send "role: admin" with it.
export const updateMeSchema = z.object({
    name: z
        .string("Enter your name")
        .trim()
        .min(2, "Use at least 2 letters")
        .max(60, "Use 60 letters or fewer"),
    profileImage: imageSchema.optional(),
    // Empty, or a number like 01712345678 or +8801712345678
    phone: z
        .string()
        .trim()
        .regex(/^((\+?88)?01[3-9]\d{8})?$/, "Enter a number like 01712345678"),
    address: z.string().trim().max(200, "Use 200 letters or fewer"),
    businessName: z.string().trim().max(60, "Use 60 letters or fewer").optional(),
    businessDescription: z
        .string()
        .trim()
        .max(500, "Use 500 letters or fewer")
        .optional(),
});

export type ListUsers = z.infer<typeof listUsersSchema>;
export type SellerDecision = z.infer<typeof sellerStatusSchema>["status"];
export type UpdateMe = z.infer<typeof updateMeSchema>;
