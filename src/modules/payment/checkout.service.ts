import { type ClientSession, ObjectId } from "mongodb";
import { connectDb } from "../../config/db.ts";
import { AppError } from "../../utils/AppError.ts";
import { notify, notifyAdmins } from "../../utils/notify.ts";
import { joinOne } from "../../utils/query.ts";
import { visibleListings } from "../listing/listing.helpers.ts";
import { checkPayment, openPaymentPage } from "./gateway.ts";
import type { Checkout } from "./payment.validation.ts";

const minutes = (count: number) => count * 60 * 1000;

// SSLCommerz only accepts payments between these two amounts.
const MIN_AMOUNT = 10;
const MAX_AMOUNT = 500_000;

// There is only one of every item. While a buyer is paying, nobody else can
// start to pay for the same item.
const reserveListing = async (listingId: ObjectId, buyerId: ObjectId) => {
    const db = await connectDb();
    const now = new Date();

    const result = await db.collection("listings").updateOne(
        {
            _id: listingId,
            status: "active",
            $or: [
                { reservedUntil: null }, // nobody is paying (or the field is missing)
                { reservedUntil: { $lt: now } }, // someone was, but the time is over
                { reservedBy: buyerId }, // it is the same buyer again
            ],
        },
        {
            $set: {
                reservedBy: buyerId,
                reservedUntil: new Date(now.getTime() + minutes(20)),
            },
        }
    );
    if (result.matchedCount === 0) {
        throw new AppError(
            409,
            "Someone else is paying for this item now. Try again in 20 minutes."
        );
    }
};

export const releaseListing = async (listingId: ObjectId, buyerId: ObjectId) => {
    const db = await connectDb();
    await db
        .collection("listings")
        .updateOne(
            { _id: listingId, reservedBy: buyerId },
            { $unset: { reservedBy: "", reservedUntil: "" } }
        );
};

// "Pay now" on the checkout page. Gives back the address of the payment page.
export const startCheckout = async (
    buyer: { id: string; email: string },
    data: Checkout
) => {
    const listingId = new ObjectId(data.listingId);
    const buyerId = new ObjectId(buyer.id);
    const db = await connectDb();
    const orders = db.collection("orders");
    const payments = db.collection("payments");

    // 1. Read the item. The price comes from here, never from the browser.
    const [listing] = await db
        .collection("listings")
        .aggregate([
            { $match: { _id: listingId } },
            ...visibleListings(),
            ...joinOne("categories", "categoryId", "category", ["name"]),
        ])
        .toArray();
    if (!listing) throw new AppError(409, "This item is not for sale any more");
    if (listing.sellerId.equals(buyerId)) {
        throw new AppError(409, "This is your own item, so you cannot buy it");
    }
    if (listing.price < MIN_AMOUNT || listing.price > MAX_AMOUNT) {
        throw new AppError(409, "Online payment works from ৳10 to ৳5,00,000");
    }

    // 2. Keep the item for this buyer while they pay.
    await reserveListing(listingId, buyerId);

    // 3. Did this buyer already start? Then use the same order again.
    const openOrder = {
        buyerId,
        listingId,
        status: "pending",
        paymentStatus: { $in: ["unpaid", "failed"] },
    };
    const oldOrder = await orders.findOne(openOrder);
    const oldPayment =
        oldOrder &&
        (await payments.findOne({
            orderId: oldOrder._id,
            status: "pending",
            amount: listing.price,
            createdAt: { $gt: new Date(Date.now() - minutes(15)) },
        }));

    // 4. Open the payment page, or use the page that is still open.
    //    One page for one order means that nobody can pay twice.
    const transactionId =
        oldPayment?.transactionId ?? `BD${new ObjectId().toString().toUpperCase()}`;
    let paymentUrl: string = oldPayment?.gatewayUrl ?? "";
    if (!paymentUrl) {
        try {
            paymentUrl = await openPaymentPage({
                transactionId,
                amount: listing.price,
                title: listing.title,
                category: listing.category?.name ?? "Other",
                name: data.name,
                email: buyer.email,
                phone: data.phone,
                address: data.address,
            });
        } catch (error) {
            await releaseListing(listingId, buyerId); // others may buy it again
            throw error;
        }
    }

    // 5. Save the order. "upsert" makes a new one if there is none yet.
    const now = new Date();
    const order = await orders.findOneAndUpdate(
        openOrder,
        {
            $set: {
                amount: listing.price,
                paymentStatus: "unpaid",
                shippingName: data.name,
                shippingPhone: data.phone,
                shippingAddress: data.address,
                updatedAt: now,
            },
            $setOnInsert: { sellerId: listing.sellerId, createdAt: now },
        },
        { upsert: true, returnDocument: "after" }
    );

    // 6. Save the payment. It stays "pending" until SSLCommerz says it is paid.
    if (!oldPayment) {
        await payments.insertOne({
            orderId: order!._id,
            transactionId,
            amount: listing.price,
            method: "SSLCommerz",
            status: "pending",
            gatewayUrl: paymentUrl,
            gatewayResponse: null,
            createdAt: now,
        });
    }
    return { url: paymentUrl };
};

type FinishResult = "sold" | "too late" | "paid twice" | "done before";

// Saves everything that changes when the money has arrived.
const saveSale = async (
    session: ClientSession,
    transactionId: string,
    paymentChanges: Record<string, unknown>
): Promise<FinishResult> => {
    const db = await connectDb();
    const orders = db.collection("orders");
    const updatedAt = new Date();

    // SSLCommerz tells us twice: with the buyer's browser, and directly.
    // Only the first one finds a payment that is not "paid" yet.
    const payment = await db.collection("payments").findOneAndUpdate(
        { transactionId, status: { $in: ["pending", "failed"] } },
        { $set: { ...paymentChanges, status: "paid" }, $unset: { gatewayUrl: "" } },
        { session }
    );
    if (!payment) return "done before";

    const _id: ObjectId = payment.orderId;
    const order = await orders.findOne({ _id }, { session });
    if (!order || ["paid", "refunded"].includes(order.paymentStatus)) {
        return "paid twice";
    }

    // Take the item out of the shop. This works for one buyer only.
    const sold =
        order.status === "pending" &&
        (await db.collection("listings").updateOne(
            { _id: order.listingId, status: "active" },
            {
                $set: { status: "sold", isFeatured: false, updatedAt },
                $unset: { reservedBy: "", reservedUntil: "" },
            },
            { session }
        ));

    if (!sold || sold.matchedCount === 0) {
        // The money arrived, but the item is gone. So ask for a refund at once.
        await orders.updateOne(
            { _id },
            {
                $set: {
                    status: "cancelled",
                    paymentStatus: "paid",
                    refundStatus: "requested",
                    refundReason: "The payment came after the item was gone.",
                    updatedAt,
                },
            },
            { session }
        );
        return "too late";
    }

    await orders.updateOne(
        { _id },
        { $set: { status: "confirmed", paymentStatus: "paid", updatedAt } },
        { session }
    );
    // Other people had started to buy the same item. They can't any more.
    await orders.updateMany(
        { listingId: order.listingId, status: "pending", _id: { $ne: _id } },
        { $set: { status: "cancelled", updatedAt } },
        { session }
    );
    return "sold";
};

// SSLCommerz says that a payment worked. Check it, and then finish the order.
// Gives back the id of the order, so we know which page to show.
export const finishPayment = async (
    transactionId: string,
    validationId: string
) => {
    const db = await connectDb();
    const payment = await db.collection("payments").findOne({ transactionId });
    if (!payment) throw new AppError(404, "Payment not found");

    const answer = await checkPayment(validationId);
    const isPaid =
        ["VALID", "VALIDATED"].includes(answer.status) &&
        answer.tran_id === transactionId &&
        answer.currency_type === "BDT" &&
        Number(answer.amount) >= payment.amount;
    if (!isPaid) {
        console.error("Payment not accepted:", transactionId, answer.status);
        return payment.orderId as ObjectId;
    }

    // A transaction means: all of these changes happen, or none of them.
    // So an order can never be paid while its item is still for sale.
    const result = await db.client.withSession((session) =>
        session.withTransaction(() =>
            saveSale(session, transactionId, {
                method: answer.card_type || "SSLCommerz",
                gatewayResponse: answer,
                paidAt: new Date(),
            })
        )
    );

    const order = await db.collection("orders").findOne({ _id: payment.orderId });
    if (order && result !== "done before") await tellEveryone(result, order);
    return payment.orderId as ObjectId;
};

const tellEveryone = async (
    result: FinishResult,
    order: { _id?: ObjectId; buyerId?: ObjectId; sellerId?: ObjectId; amount?: number }
) => {
    const name = `#${order._id!.toString().slice(-6).toUpperCase()}`;

    if (result === "sold") {
        await Promise.all([
            notify(order.buyerId!, `Your payment for order ${name} was successful.`),
            notify(order.sellerId!, `You have a new order: ${name}. Pack it and send it.`),
        ]);
        return;
    }
    // "too late" and "paid twice": the buyer must get this money back.
    await Promise.all([
        notify(order.buyerId!, `We will send back your payment for order ${name}.`),
        notifyAdmins(`Order ${name} was ${result === "too late" ? "paid after the item was gone" : "paid twice"}. Refund the buyer.`),
    ]);
};

// The payment failed, or the buyer pressed "cancel" on the payment page.
export const stopPayment = async (
    transactionId: string,
    reason: "failed" | "cancelled"
) => {
    const db = await connectDb();
    const payment = await db
        .collection("payments")
        .findOneAndUpdate(
            { transactionId, status: "pending" },
            { $set: { status: "failed" }, $unset: { gatewayUrl: "" } }
        );
    if (!payment) return undefined;

    const order = await db.collection("orders").findOneAndUpdate(
        { _id: payment.orderId, paymentStatus: "unpaid" },
        {
            $set: {
                paymentStatus: reason === "failed" ? "failed" : "unpaid",
                updatedAt: new Date(),
            },
        }
    );
    if (order) await releaseListing(order.listingId, order.buyerId);
    return payment.orderId as ObjectId;
};
