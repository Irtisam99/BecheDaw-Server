import { Router } from "express";
import { verifyToken } from "../../middleware/verifyToken.ts";
import { getMyNotifications, markAllRead } from "./notification.controller.ts";

export const notificationRoutes = Router();

// Everyone who is logged in, for their own messages
notificationRoutes.get("/", verifyToken, getMyNotifications);
notificationRoutes.patch("/read", verifyToken, markAllRead);
