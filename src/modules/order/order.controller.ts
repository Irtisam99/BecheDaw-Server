import type { RequestHandler } from "express";
import { idSchema } from "../../utils/schemas.ts";
import * as orderService from "./order.service.ts";
import {
    listOrdersSchema,
    myOrdersSchema,
    refundRequestSchema,
    refundSchema,
    saleStatusSchema,
} from "./order.validation.ts";

export const getAllOrders: RequestHandler = async (req, res) => {
    const query = listOrdersSchema.parse(req.query);
    res.json(await orderService.getAllOrders(query));
};

export const decideRefund: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const { decision } = refundSchema.parse(req.body);
    res.json(await orderService.decideRefund(id, decision));
};

// ---------- For buyers ----------

export const getMyOrders: RequestHandler = async (req, res) => {
    const query = myOrdersSchema.parse(req.query);
    res.json(await orderService.getMyOrders(req.user!.id, query));
};

export const getMyOrder: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    res.json(await orderService.getMyOrder(id, req.user!.id));
};

export const markReceived: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    res.json(await orderService.markReceived(id, req.user!.id));
};

export const cancelOrder: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    res.json(await orderService.cancelOrder(id, req.user!.id));
};

export const requestRefund: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const { reason } = refundRequestSchema.parse(req.body);
    res.json(await orderService.requestRefund(id, req.user!.id, reason));
};

// ---------- For sellers ----------

export const getMySales: RequestHandler = async (req, res) => {
    const query = myOrdersSchema.parse(req.query);
    res.json(await orderService.getMySales(req.user!.id, query));
};

export const setSaleStatus: RequestHandler = async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const { status } = saleStatusSchema.parse(req.body);
    res.json(await orderService.setSaleStatus(id, req.user!.id, status));
};
