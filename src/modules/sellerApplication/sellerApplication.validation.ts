import { z } from "zod";
import { pageQuery } from "../../utils/schemas.ts";

export const listApplicationsSchema = pageQuery.extend({
    status: z.enum(["pending", "approved", "rejected"]).optional(),
});

export const decideApplicationSchema = z.object({
    status: z.enum(["approved", "rejected"], "Choose approved or rejected"),
});

export type ListApplications = z.infer<typeof listApplicationsSchema>;
export type ApplicationDecision = z.infer<
    typeof decideApplicationSchema
>["status"];
