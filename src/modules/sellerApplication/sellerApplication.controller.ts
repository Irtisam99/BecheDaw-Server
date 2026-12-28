import type { RequestHandler } from "express";
import { idSchema } from "../../utils/schemas.ts";
import * as applicationService from "./sellerApplication.service.ts";
import {
    decideApplicationSchema,
    listApplicationsSchema,
} from "./sellerApplication.validation.ts";

export const getApplications: RequestHandler = async (req, res) => {
    const query = listApplicationsSchema.parse(req.query);
    res.json(await applicationService.getApplications(query));
};

export const decideApplication: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const { status } = decideApplicationSchema.parse(req.body);
    const adminId = req.user!.id; // adminOnly already checked req.user
    res.json(await applicationService.decideApplication(id, status, adminId));
};
