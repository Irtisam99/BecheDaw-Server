import type { RequestHandler } from "express";

// Is this person an admin? Use it after verifyToken.
export const verifyAdmin: RequestHandler = (req, res, next) => {
    if (req.user?.role !== "admin") {
        res.status(403).json({ message: "Only admins can do this" });
        return;
    }

    next();
};
