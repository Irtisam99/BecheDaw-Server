import { type Document, ObjectId } from "mongodb";
import { connectDb } from "../../config/db.ts";
import { AppError } from "../../utils/AppError.ts";
import { notify } from "../../utils/notify.ts";
import { joinOne, paginate, searchIn } from "../../utils/query.ts";
import { releaseListing } from "../payment/checkout.service.ts";
import type {
    ListOrders,
    MyOrders,
    RefundDecision,
    SaleStatus,
} from "./order.validation.ts";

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

    // This only saves the decision. The admin sends the money back in the
    // SSLCommerz merchant panel, with the transaction ID of this order.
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

// ---------- For buyers and sellers: their own orders ----------

// Adds the review of an order, if there is one.
// The review of an order has the same _id as the order (see review.service.ts).
const joinReview = joinOne("reviews", "_id", "review", [
    "rating",
    "comment",
    "createdAt",
]);

// Changes one order, but only if it still matches "filter".
// The check and the change happen in one step, so two clicks can't both work.
const changeOrder = async (id: string, filter: Document, changes: Document) => {
    const db = await connectDb();
    const order = await db
        .collection("orders")
        .findOneAndUpdate(
            { _id: new ObjectId(id), ...filter },
            { $set: { ...changes, updatedAt: new Date() } },
            { returnDocument: "after" }
        );
    if (!order) throw new AppError(409, "This order cannot be changed that way now");
    return order;
};

const shortId = (id: ObjectId) => `#${id.toString().slice(-6).toUpperCase()}`;

export const getMyOrders = async (buyerId: string, query: MyOrders) => {
    const { status, toReview, search, page } = query;
    const db = await connectDb();

    return paginate(
        db.collection("orders"),
        [
            {
                $match: {
                    buyerId: new ObjectId(buyerId),
                    ...(status && { status }),
                    ...(toReview && { status: "delivered" }),
                },
            },
            ...joinOne("users", "sellerId", "seller", ["name", "businessName"]),
            ...joinOne("listings", "listingId", "listing", ["title", "images"]),
            ...joinReview,
            { $set: { orderId: { $toString: "$_id" } } },
            {
                $match: {
                    ...searchIn(["orderId", "listing.title", "seller.name"], search),
                    ...(toReview && { review: { $exists: false } }),
                },
            },
            { $sort: { createdAt: -1, _id: -1 } },
        ],
        page
    );
};

// One order with everything the details page shows
export const getMyOrder = async (id: string, buyerId: string) => {
    const db = await connectDb();

    const [order] = await db
        .collection("orders")
        .aggregate([
            { $match: { _id: new ObjectId(id), buyerId: new ObjectId(buyerId) } },
            ...joinOne("users", "buyerId", "buyer", ["name", "email", "phone"]),
            ...joinOne("users", "sellerId", "seller", [
                "name",
                "email",
                "phone",
                "profileImage",
                "businessName",
            ]),
            ...joinOne("listings", "listingId", "listing", [
                "title",
                "images",
                "description",
                "condition",
                "location",
            ]),
            ...joinReview,
            // The payment that worked. Failed tries are not interesting here.
            {
                $lookup: {
                    from: "payments",
                    localField: "_id",
                    foreignField: "orderId",
                    as: "payment",
                    pipeline: [
                        { $match: { status: { $in: ["paid", "refunded"] } } },
                        { $project: { transactionId: 1, method: 1, createdAt: 1 } },
                    ],
                },
            },
            { $set: { payment: { $first: "$payment" } } },
        ])
        .toArray();
    if (!order) throw new AppError(404, "Order not found");
    return order;
};

export const markReceived = async (id: string, buyerId: string) => {
    const order = await changeOrder(
        id,
        { buyerId: new ObjectId(buyerId), status: "shipped" },
        { status: "delivered", deliveredAt: new Date() }
    );
    await notify(order.sellerId, `The buyer received order ${shortId(order._id)}.`);
    return order;
};

// Only before paying. After paying, the buyer can ask for a refund.
export const cancelOrder = async (id: string, buyerId: string) => {
    const order = await changeOrder(
        id,
        {
            buyerId: new ObjectId(buyerId),
            status: "pending",
            paymentStatus: { $in: ["unpaid", "failed"] },
        },
        { status: "cancelled" }
    );
    await releaseListing(order.listingId, order.buyerId); // others can buy it now
    return order;
};

// An admin decides about it in decideRefund.
export const requestRefund = async (
    id: string,
    buyerId: string,
    reason: string
) => {
    const order = await changeOrder(
        id,
        {
            buyerId: new ObjectId(buyerId),
            paymentStatus: "paid",
            refundStatus: null, // null also finds orders without this field
        },
        { refundStatus: "requested", refundReason: reason }
    );
    await notify(
        order.sellerId,
        `The buyer of order ${shortId(order._id)} asked for a refund.`
    );
    return order;
};

// Before the buyer pays, a seller must not see where the buyer lives.
const afterPayment = (field: string) => ({
    $cond: [
        { $in: ["$paymentStatus", ["paid", "refunded"]] },
        `$${field}`,
        "$$REMOVE", // leaves the field out
    ],
});
const hideUnpaidContact: Document = {
    $set: {
        "buyer.email": afterPayment("buyer.email"),
        "buyer.phone": afterPayment("buyer.phone"),
        shippingName: afterPayment("shippingName"),
        shippingPhone: afterPayment("shippingPhone"),
        shippingAddress: afterPayment("shippingAddress"),
    },
};

export const getMySales = async (sellerId: string, query: MyOrders) => {
    const { status, refund, search, page } = query;
    const db = await connectDb();

    return paginate(
        db.collection("orders"),
        [
            {
                $match: {
                    sellerId: new ObjectId(sellerId),
                    ...(status && { status }),
                    ...(refund && { refundStatus: refund }),
                },
            },
            ...joinOne("users", "buyerId", "buyer", [
                "name",
                "email",
                "phone",
                "profileImage",
            ]),
            ...joinOne("listings", "listingId", "listing", ["title", "images"]),
            ...joinReview,
            { $set: { orderId: { $toString: "$_id" } } },
            { $match: searchIn(["orderId", "listing.title", "buyer.name"], search) },
            { $sort: { createdAt: -1, _id: -1 } },
            hideUnpaidContact,
        ],
        page
    );
};

// Which status a sale must have now, before the seller can give the new one
const saleAllowedFrom: Record<SaleStatus, string> = {
    shipped: "confirmed",
    delivered: "shipped",
};

export const setSaleStatus = async (
    id: string,
    sellerId: string,
    status: SaleStatus
) => {
    const order = await changeOrder(
        id,
        {
            sellerId: new ObjectId(sellerId),
            status: saleAllowedFrom[status],
            paymentStatus: "paid",
            // Wait until the admin has decided about the refund.
            refundStatus: { $ne: "requested" },
        },
        { status, [`${status}At`]: new Date() } // shippedAt or deliveredAt
    );
    await notify(
        order.buyerId,
        status === "shipped"
            ? `Your order ${shortId(order._id)} is on its way.`
            : `Your order ${shortId(order._id)} was delivered. You can review it now.`
    );
    return order;
};
