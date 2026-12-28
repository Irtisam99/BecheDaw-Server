import type { RequestHandler } from "express";
import { verifyToken } from "./verifyToken.ts";

// Who can apply to sell? A buyer, and someone who registered as a seller but is
// not approved yet. An approved or suspended seller has nothing to apply for.
const notSellingYet: RequestHandler = (req, res, next) => {
    const { role, sellerStatus } = req.user!; // verifyToken already checked it
    const isNewSeller =
        role === "seller" &&
        (sellerStatus === "pending" || sellerStatus === "rejected");

    if (role !== "user" && !isNewSeller) {
        res.status(403).json({ message: "Your account does not need this form" });
        return;
    }

    next();
};

export const canApply = [verifyToken, notSellingYet];
