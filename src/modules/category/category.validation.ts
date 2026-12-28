import { z } from "zod";

const categoryFields = z.object(
    {
        name: z
            .string("Enter a category name")
            .trim()
            .min(2, "Use at least 2 letters for the name")
            .max(50, "Use 50 letters or fewer for the name"),
        description: z
            .string("Enter a description")
            .trim()
            .min(10, "Use at least 10 letters for the description")
            .max(300, "Use 300 letters or fewer for the description"),
        image: z.url({
            protocol: /^https$/,
            error: "Add an image link that starts with https",
        }),
        isActive: z.boolean("isActive must be true or false"),
    },
    "Send the category details"
);

// Adding: every field is needed. A new category is active if we don't say otherwise.
export const createCategorySchema = categoryFields.extend({
    isActive: categoryFields.shape.isActive.default(true),
});

// Editing: send only the fields you want to change, but at least one.
export const updateCategorySchema = categoryFields
    .partial()
    .refine((data) => Object.keys(data).length > 0, "Nothing to update");

// TypeScript types made from the rules above, so we don't write them twice.
export type CreateCategory = z.infer<typeof createCategorySchema>;
export type UpdateCategory = z.infer<typeof updateCategorySchema>;
