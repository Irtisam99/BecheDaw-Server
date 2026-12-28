import { ObjectId } from "mongodb";
import { connectDb } from "../../config/db.ts";
import { AppError } from "../../utils/AppError.ts";
import { notify } from "../../utils/notify.ts";
import { joinOne, paginate, searchIn } from "../../utils/query.ts";
import type { ListOrders, RefundDecision } from "./order.validation.ts";

// The first and last moment of the chosen days, in Bangladesh time (+06:00)
const dateFilter = (from?: string, to?: string) => {
    if (!from && !to) return {};
    return {
        createdAt: {
            ...(from && { $gte: new Date(`${from}T00:00:00+06:00`) }),
            ...(to && { $lte: new Date(`${to}T23:59:59.999+06:00`) }),
        },
    };
};

// Every order on the website, for the admin
export const getAllOrders = async (query: ListOrders) => {
    const { status, paymentStatus, refund, from, to, search, page } = query;
    const db = await connectDb();

    return paginate(
        db.collection("orders"),
        [
            {
                $match: {
                    ...(status && { status }),
                    ...(paymentStatus && { paymentStatus }),
                    ...(refund && { refundStatus: refund }),
                    ...dateFilter(from, to),
                },
            },
            ...joinOne("users", "buyerId", "buyer", ["name", "email"]),
            ...joinOne("users", "sellerId", "seller", ["name", "email"]),
            ...joinOne("listings", "listingId", "listing", ["title", "images"]),
            // An id is not text, so make a text copy to search in.
            { $set: { orderId: { $toString: "$_id" } } },
            {
                $match: searchIn(
                    [
                        "orderId",
                        "buyer.name",
                        "buyer.email",
                        "seller.name",
                        "seller.email",
                    ],
                    search
                ),
            },
            { $sort: { createdAt: -1, _id: -1 } },
        ],
        page
    );
};

// The buyer asks for a refund (refundStatus: "requested"). The admin decides here.
export const decideRefund = async (id: string, decision: RefundDecision) => {
    const _id = new ObjectId(id);
    const db = await connectDb();

    // TODO: when payment is added, send the money back with the payment
    // company here first. Only continue if that works.
    const order = await db.collection("orders").findOneAndUpdate(
        { _id, refundStatus: "requested", paymentStatus: "paid" },
        {
            $set: {
                refundStatus: decision,
                updatedAt: new Date(),
                ...(decision === "approved" && {
                    status: "refunded",
                    paymentStatus: "refunded",
                }),
            },
        },
        { returnDocument: "after" }
    );
    if (!order) {
        throw new AppError(409, "This order has no refund request to decide");
    }

    if (decision === "approved") {
        await db
            .collection("payments")
            .updateMany(
                { orderId: _id, status: "paid" },
                { $set: { status: "refunded" } }
            );
    }

    await notify(order.buyerId, `Your refund request was ${decision}.`);
    return order;
};
