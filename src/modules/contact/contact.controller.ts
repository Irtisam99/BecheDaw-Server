import type { RequestHandler } from "express";
import { notifyAdmins } from "../../utils/notify.ts";
import { contactSchema } from "./contact.validation.ts";

// The message goes to the bell in the dashboard of every admin.
// The admin answers by email, so the email is part of the message.
export const sendMessage: RequestHandler = async (req, res) => {
    const { name, email, topic, message } = contactSchema.parse(req.body);
    await notifyAdmins(`${topic}, from ${name} (${email}): ${message}`);
    res.status(201).json({ message: "Message sent" });
};
