import { z } from "zod";
import { imageSchema, pageQuery } from "../../utils/schemas.ts";

export const listApplicationsSchema = pageQuery.extend({
    status: z.enum(["pending", "approved", "rejected"]).optional(),
});

export const decideApplicationSchema = z.object({
    status: z.enum(["approved", "rejected"], "Choose approved or rejected"),
});

export const createApplicationSchema = z.object({
    businessName: z
        .string("Enter your shop name")
        .trim()
        .min(3, "Use at least 3 letters")
        .max(60, "Use 60 letters or fewer"),
    businessDescription: z
        .string("Tell us what you want to sell")
        .trim()
        .min(20, "Use at least 20 letters")
        .max(500, "Use 500 letters or fewer"),
    nidOrDocument: imageSchema,
});

export type ListApplications = z.infer<typeof listApplicationsSchema>;
export type ApplicationDecision = z.infer<
    typeof decideApplicationSchema
>["status"];
export type CreateApplication = z.infer<typeof createApplicationSchema>;
