import { Router } from "express";
import { adminOnly } from "../../middleware/adminOnly.ts";
import {
    getUserDetails,
    getUsers,
    promoteToSeller,
    setBanned,
    setSellerStatus,
} from "./user.controller.ts";

export const userRoutes = Router();

// Admin only
userRoutes.get("/", adminOnly, getUsers);
userRoutes.get("/:id", adminOnly, getUserDetails);
userRoutes.patch("/:id/ban", adminOnly, setBanned);
userRoutes.patch("/:id/promote", adminOnly, promoteToSeller);
userRoutes.patch("/:id/seller-status", adminOnly, setSellerStatus);
