import { z } from "zod";

export const contactSchema = z.object(
    {
        name: z
            .string("Enter your name")
            .trim()
            .min(2, "Enter your name")
            .max(60, "Use 60 letters or fewer"),
        email: z.email("Enter a full email, like name@example.com").max(100),
        topic: z.enum(
            ["Buying", "Selling", "Payment", "Something else"],
            "Choose a topic"
        ),
        message: z
            .string("Write your message")
            .trim()
            .min(10, "Use at least 10 letters")
            .max(500, "Use 500 letters or fewer"),
    },
    "Send your message"
);
