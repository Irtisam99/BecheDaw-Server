import { verifySeller } from "./verifySeller.ts";
import { verifyToken } from "./verifyToken.ts";

// Logged in + approved seller. Use it in front of every seller route.
export const sellerOnly = [verifyToken, verifySeller];
