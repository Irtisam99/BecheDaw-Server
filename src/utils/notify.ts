import type { ObjectId } from "mongodb";
import { connectDb } from "../config/db.ts";

// Saves a message for one user. Their dashboard will show it later.
export const notify = async (userId: ObjectId, message: string) => {
    const db = await connectDb();
    await db.collection("notifications").insertOne({
        userId,
        message,
        isRead: false,
        createdAt: new Date(),
    });
};

// Saves the same message for every admin.
export const notifyAdmins = async (message: string) => {
    const db = await connectDb();
    const admins = await db.collection("users").find({ role: "admin" }).toArray();
    await Promise.all(admins.map((admin) => notify(admin._id, message)));
};
