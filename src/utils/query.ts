import type { Collection, Document } from "mongodb";

const PAGE_SIZE = 10;

// Runs a pipeline, but gives back only one page of the result.
// $facet does two jobs in one trip: it takes the page and counts everything.
export const paginate = async (
    collection: Collection,
    pipeline: Document[],
    page: number
) => {
    const [result] = await collection
        .aggregate([
            ...pipeline,
            {
                $facet: {
                    items: [
                        { $skip: (page - 1) * PAGE_SIZE },
                        { $limit: PAGE_SIZE },
                    ],
                    count: [{ $count: "total" }],
                },
            },
        ])
        .toArray();

    const total: number = result?.count[0]?.total ?? 0;
    return {
        items: result?.items ?? [],
        total,
        page,
        pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    };
};

// Brings one document from another collection.
// joinOne("users", "sellerId", "seller", ["name"]) adds seller: { _id, name }
export const joinOne = (
    from: string,
    localField: string,
    as: string,
    fields: string[]
): Document[] => [
    {
        $lookup: {
            from,
            localField,
            foreignField: "_id",
            as,
            pipeline: [
                { $project: Object.fromEntries(fields.map((f) => [f, 1])) },
            ],
        },
    },
    // $lookup gives a list. This turns it into one object (or keeps it empty).
    { $unwind: { path: `$${as}`, preserveNullAndEmptyArrays: true } },
];

// Finds the text in any of these fields. Big and small letters are the same.
export const searchIn = (fields: string[], text: string): Document => {
    if (!text) return {};

    // Letters like . or * have a special meaning in a search, so make them plain.
    const safeText = text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return {
        $or: fields.map((field) => ({
            [field]: { $regex: safeText, $options: "i" },
        })),
    };
};
