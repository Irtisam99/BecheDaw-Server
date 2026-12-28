import type { RequestHandler } from "express";
import * as paymentService from "./payment.service.ts";
import { listPaymentsSchema } from "./payment.validation.ts";

export const getAllPayments: RequestHandler = async (req, res) => {
    const query = listPaymentsSchema.parse(req.query);
    res.json(await paymentService.getAllPayments(query));
};
