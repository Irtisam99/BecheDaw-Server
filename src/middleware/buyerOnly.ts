import { verifyToken } from "./verifyToken.ts";
import { verifyUser } from "./verifyUser.ts";

// Logged in + buyer. For things a seller does not need, like applying to sell.
export const buyerOnly = [verifyToken, verifyUser];
