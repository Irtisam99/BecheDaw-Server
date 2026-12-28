import type { RequestHandler } from "express";

// Is this person a buyer? Use it after verifyToken.
export const verifyUser: RequestHandler = (req, res, next) => {
    if (req.user?.role !== "user") {
        res.status(403).json({ message: "Only buyers can do this" });
        return;
    }

    next();
};
