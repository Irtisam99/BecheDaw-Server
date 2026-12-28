import { ObjectId } from "mongodb";
import { connectDb } from "../../config/db.ts";
import { joinOne, paginate, searchIn } from "../../utils/query.ts";
import type { ListPayments, MyPayments } from "./payment.validation.ts";

// Every payment, for the admin. "money" is the total of each status.
export const getAllPayments = async (query: ListPayments) => {
    const { status, search, page } = query;
    const db = await connectDb();
    const payments = db.collection("payments");

    const [result, totals] = await Promise.all([
        paginate(
            payments,
            [
                { $match: status ? { status } : {} },
                ...joinOne("orders", "orderId", "order", ["buyerId", "sellerId"]),
                ...joinOne("users", "order.buyerId", "buyer", ["name", "email"]),
                ...joinOne("users", "order.sellerId", "seller", ["name", "email"]),
                { $set: { orderIdText: { $toString: "$orderId" } } },
                {
                    $match: searchIn(
                        [
                            "transactionId",
                            "orderIdText",
                            "buyer.name",
                            "seller.name",
                        ],
                        search
                    ),
                },
                // The bank's full answer is not needed in the browser.
                { $project: { gatewayResponse: 0, order: 0, orderIdText: 0 } },
                { $sort: { createdAt: -1, _id: -1 } },
            ],
            page
        ),
        payments
            .aggregate([
                { $group: { _id: "$status", amount: { $sum: "$amount" } } },
            ])
            .toArray(),
    ]);

    const money = { paid: 0, pending: 0, refunded: 0, failed: 0 };
    for (const item of totals) money[item._id as keyof typeof money] = item.amount;

    return { ...result, money };
};

// The payments of one person. A payment only knows its order, so we start
// from that person's orders and then collect the payments of each order.
export const getMyPayments = async (
    role: "buyerId" | "sellerId",
    userId: string,
    query: MyPayments
) => {
    const { search, page } = query;
    const db = await connectDb();

    return paginate(
        db.collection("orders"),
        [
            { $match: { [role]: new ObjectId(userId) } },
            {
                $lookup: {
                    from: "payments",
                    localField: "_id",
                    foreignField: "orderId",
                    as: "payment",
                },
            },
            { $unwind: "$payment" }, // one row for each payment
            ...joinOne("listings", "listingId", "listing", ["title"]),
            {
                $project: {
                    _id: "$payment._id",
                    orderId: "$_id",
                    transactionId: "$payment.transactionId",
                    amount: "$payment.amount",
                    method: "$payment.method",
                    status: "$payment.status",
                    createdAt: "$payment.createdAt",
                    listing: 1,
                },
            },
            { $match: searchIn(["transactionId", "listing.title"], search) },
            { $sort: { createdAt: -1, _id: -1 } },
        ],
        page
    );
};
