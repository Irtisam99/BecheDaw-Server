import type { RequestHandler } from "express";

// Is this person an approved seller? Use it after verifyToken.
export const verifySeller: RequestHandler = (req, res, next) => {
    if (req.user?.role !== "seller") {
        res.status(403).json({ message: "Only sellers can do this" });
        return;
    }
    if (req.user.sellerStatus === "suspended") {
        res.status(403).json({ message: "Your seller account is suspended" });
        return;
    }
    if (req.user.sellerStatus !== "approved") {
        res.status(403).json({ message: "An admin has to approve your seller account first" });
        return;
    }

    next();
};
