import { ObjectId } from "mongodb";
import { connectDb } from "../../config/db.ts";

// New messages are saved by utils/notify.ts. This file reads them.

export const getMyNotifications = async (id: string) => {
    const userId = new ObjectId(id);
    const db = await connectDb();
    const notifications = db.collection("notifications");

    const [items, unread] = await Promise.all([
        notifications
            .find({ userId })
            .sort({ createdAt: -1, _id: -1 })
            .limit(15)
            .toArray(),
        notifications.countDocuments({ userId, isRead: false }),
    ]);
    return { items, unread };
};

export const markAllRead = async (id: string) => {
    const db = await connectDb();
    await db
        .collection("notifications")
        .updateMany(
            { userId: new ObjectId(id), isRead: false },
            { $set: { isRead: true } }
        );
};
