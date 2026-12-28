import { Router } from "express";
import { adminOnly } from "../../middleware/adminOnly.ts";
import { verifyToken } from "../../middleware/verifyToken.ts";
import {
    addToWishlist,
    getMe,
    getUserDetails,
    getUsers,
    getWishlist,
    promoteToSeller,
    removeFromWishlist,
    setBanned,
    setSellerStatus,
    updateMe,
} from "./user.controller.ts";

export const userRoutes = Router();

// Everyone who is logged in, for their own account.
// These must stay above "/:id", or Express thinks "me" is an id.
userRoutes.get("/me", verifyToken, getMe);
userRoutes.patch("/me", verifyToken, updateMe);
userRoutes.get("/me/wishlist", verifyToken, getWishlist);
userRoutes.post("/me/wishlist/:listingId", verifyToken, addToWishlist);
userRoutes.delete("/me/wishlist/:listingId", verifyToken, removeFromWishlist);

// Admin only
userRoutes.get("/", adminOnly, getUsers);
userRoutes.get("/:id", adminOnly, getUserDetails);
userRoutes.patch("/:id/ban", adminOnly, setBanned);
userRoutes.patch("/:id/promote", adminOnly, promoteToSeller);
userRoutes.patch("/:id/seller-status", adminOnly, setSellerStatus);
