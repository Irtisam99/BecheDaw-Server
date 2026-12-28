import type { RequestHandler } from "express";
import * as statsService from "./stats.service.ts";

export const getAdminStats: RequestHandler = async (req, res) => {
    res.json(await statsService.getAdminStats());
};
