import { verifyAdmin } from "./verifyAdmin.ts";
import { verifyToken } from "./verifyToken.ts";

// Logged in + admin. Use it in front of every admin route.
export const adminOnly = [verifyToken, verifyAdmin];
