import { Router } from "express";
import { adminOnly } from "../../middleware/adminOnly.ts";
import { getAdminStats } from "./stats.controller.ts";

export const statsRoutes = Router();

statsRoutes.get("/admin", adminOnly, getAdminStats);
