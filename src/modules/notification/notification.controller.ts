import type { RequestHandler } from "express";
import * as notificationService from "./notification.service.ts";

export const getMyNotifications: RequestHandler = async (req, res) => {
    res.json(await notificationService.getMyNotifications(req.user!.id));
};

export const markAllRead: RequestHandler = async (req, res) => {
    await notificationService.markAllRead(req.user!.id);
    res.json({ message: "All read" });
};
