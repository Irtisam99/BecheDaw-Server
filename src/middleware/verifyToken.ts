import type { RequestHandler } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";

// What BetterAuth puts inside the token (see definePayload in the client's auth.ts)
type TokenUser = {
    id: string;
    name: string;
    email: string;
    role: "user" | "seller" | "admin";
    sellerStatus: "pending" | "approved" | "rejected" | null;
};

// Tell TypeScript that req.user exists
declare global {
    namespace Express {
        interface Request {
            user?: TokenUser;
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

    try {
        const { payload } = await jwtVerify<TokenUser>(token, publicKeys, {
            issuer: clientUrl,
            audience: clientUrl,
        });
        req.user = payload;
    } catch {
        res.status(401).json({ message: "Your login is not valid. Log in again." });
        return;
    }

    next();
};
