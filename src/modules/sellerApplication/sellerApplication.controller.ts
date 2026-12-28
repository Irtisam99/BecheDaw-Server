import type { RequestHandler } from "express";
import { idSchema } from "../../utils/schemas.ts";
import * as applicationService from "./sellerApplication.service.ts";
import {
    createApplicationSchema,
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

export const getMyApplication: RequestHandler = async (req, res) => {
    res.json(await applicationService.getMyApplication(req.user!.id));
};

export const createApplication: RequestHandler = async (req, res) => {
    const data = createApplicationSchema.parse(req.body);
    await applicationService.createApplication(req.user!.id, data);
    res.status(201).json({ message: "Application sent" });
};
