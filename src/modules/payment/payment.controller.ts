import type { RequestHandler } from "express";
import * as paymentService from "./payment.service.ts";
import { listPaymentsSchema, myPaymentsSchema } from "./payment.validation.ts";

export const getAllPayments: RequestHandler = async (req, res) => {
    const query = listPaymentsSchema.parse(req.query);
    res.json(await paymentService.getAllPayments(query));
};

// What I paid as a buyer
export const getMyPayments: RequestHandler = async (req, res) => {
    const query = myPaymentsSchema.parse(req.query);
    res.json(await paymentService.getMyPayments("buyerId", req.user!.id, query));
};

// What buyers paid me as a seller
export const getMyIncome: RequestHandler = async (req, res) => {
    const query = myPaymentsSchema.parse(req.query);
    res.json(await paymentService.getMyPayments("sellerId", req.user!.id, query));
};
