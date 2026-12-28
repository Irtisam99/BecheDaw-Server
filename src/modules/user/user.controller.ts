import type { RequestHandler } from "express";
import { idSchema } from "../../utils/schemas.ts";
import * as userService from "./user.service.ts";
import {
    banSchema,
    listUsersSchema,
    sellerStatusSchema,
    updateMeSchema,
} from "./user.validation.ts";

export const getUsers: RequestHandler = async (req, res) => {
    const query = listUsersSchema.parse(req.query);
    res.json(await userService.getUsers(query));
};

export const getUserDetails: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    res.json(await userService.getUserDetails(id));
};

export const setBanned: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const { isBanned } = banSchema.parse(req.body);
    res.json(await userService.setBanned(id, isBanned));
};

export const promoteToSeller: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    res.json(await userService.promoteToSeller(id));
};

export const setSellerStatus: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const { status } = sellerStatusSchema.parse(req.body);
    res.json(await userService.setSellerStatus(id, status, req.user!.id));
};

// ---------- My own account ----------

export const getMe: RequestHandler = async (req, res) => {
    res.json(await userService.getMe(req.user!.id));
};

export const updateMe: RequestHandler = async (req, res) => {
    const data = updateMeSchema.parse(req.body);
    res.json(await userService.updateMe(req.user!.id, data));
};

export const getWishlist: RequestHandler = async (req, res) => {
    res.json(await userService.getWishlist(req.user!.id));
};

export const addToWishlist: RequestHandler = async (req, res) => {
    const listingId = idSchema.parse(req.params.listingId);
    await userService.addToWishlist(req.user!.id, listingId);
    res.json({ message: "Saved to your wishlist" });
};

export const removeFromWishlist: RequestHandler = async (req, res) => {
    const listingId = idSchema.parse(req.params.listingId);
    await userService.removeFromWishlist(req.user!.id, listingId);
    res.json({ message: "Removed from your wishlist" });
};
