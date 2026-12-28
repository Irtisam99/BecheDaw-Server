import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { AppError } from "../utils/AppError.ts";

// Runs when no route matches the address.
export const notFound: RequestHandler = (req, res) => {
    res.status(404).json({ message: "This address does not exist" });
};

// Every error from every route ends up here, so controllers don't need try/catch.
// Express knows this is an error handler because it has 4 parameters.
export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
    // 1. zod found wrong data. Send one message for each wrong field.
    if (error instanceof ZodError) {
        const errors: Record<string, string> = {};
        for (const issue of error.issues) {
            errors[issue.path.join(".") || "form"] = issue.message;
        }
        res.status(400).json({ message: error.issues[0]?.message, errors });
        return;
    }

    // 2. A mistake we expected, like "Category not found".
    if (error instanceof AppError) {
        res.status(error.status).json({ message: error.message });
        return;
    }

    // 3. The body was not correct JSON.
    if (error.type === "entity.parse.failed") {
        res.status(400).json({ message: "The request is not valid JSON" });
        return;
    }

    // 4. Anything else is a real problem. Log it for us, but hide the details.
    console.error(error);
    res.status(500).json({ message: "Something went wrong. Try again." });
};
