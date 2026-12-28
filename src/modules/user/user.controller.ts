import type { RequestHandler } from "express";
import { idSchema } from "../../utils/schemas.ts";
import * as userService from "./user.service.ts";
import {
    banSchema,
    listUsersSchema,
    sellerStatusSchema,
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
    res.json(await userService.setSellerStatus(id, status));
};
