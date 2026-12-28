import { verifyToken } from "./verifyToken.ts";
import { verifyUser } from "./verifyUser.ts";

// Logged in + buyer. For things only a buyer has, like the buyer overview.
export const buyerOnly = [verifyToken, verifyUser];
