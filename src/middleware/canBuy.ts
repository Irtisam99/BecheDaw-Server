import type { RequestHandler } from "express";
import { verifyToken } from "./verifyToken.ts";

// Buyers and sellers can buy. An admin has no page with orders, so they can't.
const notAdmin: RequestHandler = (req, res, next) => {
    if (req.user?.role === "admin") {
        res.status(403).json({ message: "Use a buyer account to buy something" });
        return;
    }

    next();
};

export const canBuy = [verifyToken, notAdmin];
