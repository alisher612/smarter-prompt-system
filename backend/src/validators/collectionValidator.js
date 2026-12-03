
import { z } from "zod";

// Collection name.
const collectionNameSchema = z
    .string()
    .trim()
    .min(2, "Collection name must contain at least 2 characters.")
    .max(50, "Collection name cannot exceed 50 characters.");

// Optional collection description.
const collectionDescriptionSchema = z
    .string()
    .trim()
    .max(300, "Description cannot exceed 300 characters.");

// Hexadecimal color.
const collectionColorSchema = z
    .string()
    .regex(
        /^#[0-9A-Fa-f]{6}$/,
        "Collection color must be a valid hexadecimal color."
    );

// Create collection.
export const createCollectionSchema = z
    .object({
        name: collectionNameSchema,

        description: collectionDescriptionSchema
            .optional()
            .default(""),

        color: collectionColorSchema
            .optional()
            .default("#6366f1"),
    })
    .strict();

// Update collection.
export const updateCollectionSchema = z
    .object({
        name: collectionNameSchema.optional(),

        description: collectionDescriptionSchema.optional(),

        color: collectionColorSchema.optional(),
    })
    .strict()
    .refine(
        (data) => Object.keys(data).length > 0,
        {
            message: "At least one field must be provided for an update.",
        }
    );

// List and paginate collections.
export const listCollectionsSchema = z
    .object({
        search: z
            .string()
            .trim()
            .max(100, "Search cannot exceed 100 characters.")
            .optional(),

        page: z.coerce
            .number()
            .int()
            .min(1)
            .default(1),

        limit: z.coerce
            .number()
            .int()
            .min(1)
            .max(50)
            .default(12),

        sort: z
            .enum(["newest", "oldest", "name_asc", "name_desc"])
            .default("newest"),
    })
    .strict();

// Validate collection ID route parameters.
export const collectionIdParamSchema = z
    .object({
        collectionId: z
            .string()
            .regex(/^[0-9a-fA-F]{24}$/, "A valid collection ID is required."),
    })
    .strict();
