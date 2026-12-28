import { z } from "zod";

// Rules that many modules share.

// MongoDB ids are always 24 characters, made of 0-9 and a-f.
export const idSchema = z
    .string()
    .regex(/^[0-9a-f]{24}$/i, "This id is not valid");

// Every admin table can be searched and has pages: ?search=phone&page=2
export const pageQuery = z.object({
    search: z.string().trim().max(100).default(""),
    page: z.coerce.number().int().min(1).default(1),
});

// A link to a picture, like the one imgbb gives us
export const imageSchema = z.url({
    protocol: /^https$/,
    error: "Add an image link that starts with https",
});

// A mobile number in Bangladesh, like 01712345678 or +8801712345678
export const phoneSchema = z
    .string("Enter a phone number")
    .trim()
    .regex(/^(\+?88)?01[3-9]\d{8}$/, "Enter a number like 01712345678");
