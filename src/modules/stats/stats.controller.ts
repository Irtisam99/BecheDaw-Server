import type { RequestHandler } from "express";
import * as statsService from "./stats.service.ts";

export const getAdminStats: RequestHandler = async (req, res) => {
    res.json(await statsService.getAdminStats());
};

export const getSellerStats: RequestHandler = async (req, res) => {
    res.json(await statsService.getSellerStats(req.user!.id));
};

export const getBuyerStats: RequestHandler = async (req, res) => {
    res.json(await statsService.getBuyerStats(req.user!.id));
};
