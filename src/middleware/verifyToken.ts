import type { RequestHandler } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { ObjectId } from "mongodb";
import { connectDb } from "../config/db.ts";

// Who is making the request
type RequestUser = {
    id: string;
    name: string;
    email: string;
    role: "user" | "seller" | "admin";
    sellerStatus: "pending" | "approved" | "rejected" | "suspended" | null;
};

// Tell TypeScript that req.user exists
declare global {
    namespace Express {
        interface Request {
            user?: RequestUser;
        }
    }
}

const clientUrl = process.env.CLIENT_URL as string;

// BetterAuth's public keys. They can check a token but cannot make one.
const publicKeys = createRemoteJWKSet(new URL("/api/auth/jwks", clientUrl));

// Is this person logged in? The client sends: Authorization: Bearer <token>
export const verifyToken: RequestHandler = async (req, res, next) => {
    const token = req.headers.authorization?.split(" ")[1];
    if (!token) {
        res.status(401).json({ message: "Please log in first" });
        return;
    }

    let userId: string;
    try {
        const { payload } = await jwtVerify<{ id: string }>(token, publicKeys, {
            issuer: clientUrl,
            audience: clientUrl,
        });
        userId = payload.id;
    } catch {
        res.status(401).json({ message: "Your login is not valid. Log in again." });
        return;
    }

    // The token can be up to 15 minutes old. Read the user again, so a ban
    // or a new role works immediately.
    const db = await connectDb();
    const user = await db.collection("users").findOne({ _id: new ObjectId(userId) });
    if (!user || user.isBanned) {
        res.status(403).json({ message: "This account cannot be used any more" });
        return;
    }

    req.user = {
        id: userId,
        name: user.name,
        email: user.email,
        role: user.role,
        sellerStatus: user.sellerStatus,
    };
    next();
};
