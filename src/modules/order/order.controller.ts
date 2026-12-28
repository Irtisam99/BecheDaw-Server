import type { RequestHandler } from "express";
import { idSchema } from "../../utils/schemas.ts";
import * as orderService from "./order.service.ts";
import { listOrdersSchema, refundSchema } from "./order.validation.ts";

export const getAllOrders: RequestHandler = async (req, res) => {
    const query = listOrdersSchema.parse(req.query);
    res.json(await orderService.getAllOrders(query));
};

export const decideRefund: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const { decision } = refundSchema.parse(req.body);
    res.json(await orderService.decideRefund(id, decision));
};
