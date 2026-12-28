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
