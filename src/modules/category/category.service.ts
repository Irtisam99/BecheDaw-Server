import { ObjectId } from "mongodb";
import { connectDb } from "../../config/db.ts";
import { AppError } from "../../utils/AppError.ts";
import type { CreateCategory, UpdateCategory } from "./category.validation.ts";

// What one category looks like in the database (MongoDB adds _id itself)
type Category = CreateCategory & { createdAt: Date };

const getCollection = async () => {
    const db = await connectDb();
    return db.collection<Category>("categories");
};

// Stops two categories from having the same name.
// strength: 2 means "Books" and "books" count as the same.
const checkNameIsFree = async (name: string, ownId?: ObjectId) => {
    const categories = await getCollection();
    const existing = await categories.findOne(
        { name },
        { collation: { locale: "en", strength: 2 } }
    );

    // When editing, finding the category itself is fine.
    if (existing && !existing._id.equals(ownId)) {
        throw new AppError(409, "A category with this name already exists");
    }
};

// For visitors: only active categories, from A to Z
export const getActiveCategories = async () => {
    const categories = await getCollection();
    return categories.find({ isActive: true }).sort({ name: 1 }).toArray();
};

// For the admin: inactive ones too
export const getAllCategories = async () => {
    const categories = await getCollection();
    return categories.find().sort({ name: 1 }).toArray();
};

export const createCategory = async (data: CreateCategory) => {
    await checkNameIsFree(data.name);

    const categories = await getCollection();
    const category = { ...data, createdAt: new Date() };
    const result = await categories.insertOne(category);
    return { ...category, _id: result.insertedId };
};

export const updateCategory = async (id: string, data: UpdateCategory) => {
    const _id = new ObjectId(id);
    if (data.name) await checkNameIsFree(data.name, _id);

    const categories = await getCollection();
    const category = await categories.findOneAndUpdate(
        { _id },
        { $set: data },
        { returnDocument: "after" } // give back the new version, not the old one
    );

    if (!category) throw new AppError(404, "Category not found");
    return category;
};

export const deleteCategory = async (id: string) => {
    const _id = new ObjectId(id);
    const db = await connectDb();

    // Listings will save their category as an ObjectId in "categoryId".
    const listing = await db.collection("listings").findOne({ categoryId: _id });
    if (listing) {
        throw new AppError(
            409,
            "This category has listings, so it cannot be deleted. Make it inactive instead."
        );
    }

    const categories = await getCollection();
    const result = await categories.deleteOne({ _id });
    if (result.deletedCount === 0) throw new AppError(404, "Category not found");
};
