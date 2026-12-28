import { AppError } from "../../utils/AppError.ts";

// This is the only file that talks to SSLCommerz, our payment company.

// The sandbox is their test version: nobody pays real money there.
const gatewayUrl =
    process.env.SSL_IS_LIVE === "true"
        ? "https://securepay.sslcommerz.com"
        : "https://sandbox.sslcommerz.com";

// The address of this server. SSLCommerz sends the buyer back to it.
const serverUrl =
    process.env.SERVER_URL ?? `http://localhost:${process.env.PORT ?? 8000}`;

const getStore = () => {
    const { SSL_STORE_ID, SSL_STORE_PASSWORD } = process.env;
    if (!SSL_STORE_ID || !SSL_STORE_PASSWORD) {
        throw new AppError(503, "Online payment is not set up yet");
    }
    return { store_id: SSL_STORE_ID, store_passwd: SSL_STORE_PASSWORD };
};

// Sends a request, and gives one clear error for everything that can go wrong.
const callGateway = async (path: string, options?: RequestInit) => {
    try {
        const response = await fetch(gatewayUrl + path, {
            ...options,
            signal: AbortSignal.timeout(15_000), // stop waiting after 15 seconds
        });
        return await response.json();
    } catch (error) {
        console.error("SSLCommerz:", error);
        throw new AppError(502, "The payment company did not answer. Try again.");
    }
};

export type PaymentDetails = {
    transactionId: string;
    amount: number;
    title: string;
    category: string;
    name: string;
    email: string;
    phone: string;
    address: string;
};

// Tells SSLCommerz what will be paid. They answer with the address of the
// payment page, and we send the buyer there.
export const openPaymentPage = async (details: PaymentDetails) => {
    // "House 12, Dhanmondi, Dhaka" -> "Dhaka"
    const city = details.address.split(",").pop()?.trim() || "Dhaka";

    const fields = {
        ...getStore(),
        total_amount: String(details.amount),
        currency: "BDT",
        tran_id: details.transactionId,
        success_url: `${serverUrl}/payments/success`,
        fail_url: `${serverUrl}/payments/fail`,
        cancel_url: `${serverUrl}/payments/cancel`,
        ipn_url: `${serverUrl}/payments/ipn`,

        product_name: details.title,
        product_category: details.category,
        product_profile: "physical-goods",
        num_of_item: "1",

        cus_name: details.name,
        cus_email: details.email,
        cus_phone: details.phone,
        cus_add1: details.address,
        cus_city: city,
        cus_postcode: "1000",
        cus_country: "Bangladesh",

        shipping_method: "Courier",
        ship_name: details.name,
        ship_add1: details.address,
        ship_city: city,
        ship_postcode: "1000",
        ship_country: "Bangladesh",
    };

    const result = await callGateway("/gwprocess/v4/api.php", {
        method: "POST",
        body: new URLSearchParams(fields),
    });
    if (result.status !== "SUCCESS" || !result.GatewayPageURL) {
        console.error("SSLCommerz said no:", result.failedreason);
        throw new AppError(502, "The payment page did not open. Try again.");
    }
    return String(result.GatewayPageURL);
};

// Asks SSLCommerz directly: was this really paid, and how much?
// We never believe the browser, because anyone can send us "I paid".
export const checkPayment = async (validationId: string) => {
    const query = new URLSearchParams({
        ...getStore(),
        val_id: validationId,
        v: "1",
        format: "json",
    });
    return callGateway(`/validator/api/validationserverAPI.php?${query}`);
};
