
import { z } from "zod";

import {
    PROMPT_CATEGORIES,
    PROMPT_VERSION_SOURCES,
} from "../constants/app.constants.js";

// Reusable MongoDB ObjectId validation.
const objectIdSchema = z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "A valid ID is required.");

// Reusable prompt title.
const titleSchema = z
    .string()
    .trim()
    .min(3, "Title must contain at least 3 characters.")
    .max(100, "Title cannot exceed 100 characters.");

// Reusable prompt description.
const descriptionSchema = z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters.");

// Reusable prompt content.
const contentSchema = z
    .string()
    .trim()
    .min(1, "Prompt content cannot be empty.")
    .max(50000, "Prompt content cannot exceed 50,000 characters.");

// Reusable tags.
const tagsSchema = z
    .array(
        z
            .string()
            .trim()
            .toLowerCase()
            .min(1, "Tags cannot be empty.")
            .max(30, "Each tag cannot exceed 30 characters.")
    )
    .max(10, "A prompt cannot have more than 10 tags.")
    .refine(
        (tags) => new Set(tags).size === tags.length,
        {
            message: "Tags must be unique.",
        }
    );

// Collection reference. Null means no collection.
const collectionIdSchema = objectIdSchema.nullable();

// Fields used when creating a saved prompt.
const promptFields = {
    title: titleSchema,

    description: descriptionSchema.optional().default(""),

    category: z
        .enum(PROMPT_CATEGORIES)
        .optional()
        .default("general"),

    content: contentSchema,

    collectionId: collectionIdSchema
        .optional()
        .default(null),

    tags: tagsSchema
        .optional()
        .default([]),

    source: z
        .enum([
            PROMPT_VERSION_SOURCES.ORIGINAL,
            PROMPT_VERSION_SOURCES.OPTIMIZED,
            PROMPT_VERSION_SOURCES.EDITED,
        ])
        .optional()
        .default(PROMPT_VERSION_SOURCES.ORIGINAL),

    changeNote: z
        .string()
        .trim()
        .max(500, "Change note cannot exceed 500 characters.")
        .optional()
        .default(""),
};

// Create a saved prompt.
export const createPromptSchema = z
    .object(promptFields)
    .strict();

// Update prompt metadata without creating a new version.
export const updatePromptMetadataSchema = z
    .object({
        title: titleSchema.optional(),

        description: descriptionSchema.optional(),

        category: z
            .enum(PROMPT_CATEGORIES)
            .optional(),

        collectionId: collectionIdSchema.optional(),

        tags: tagsSchema.optional(),
    })
    .strict()
    .refine(
        (data) => Object.keys(data).length > 0,
        {
            message: "At least one field must be provided for an update.",
        }
    );

// Update prompt content and create a new version.
export const updatePromptContentSchema = z
    .object({
        content: contentSchema,

        source: z
            .enum([
                PROMPT_VERSION_SOURCES.OPTIMIZED,
                PROMPT_VERSION_SOURCES.EDITED,
            ])
            .optional()
            .default(PROMPT_VERSION_SOURCES.EDITED),

        changeNote: z
            .string()
            .trim()
            .max(500, "Change note cannot exceed 500 characters.")
            .optional()
            .default(""),
    })
    .strict();

// Toggle prompt favorite status.
export const updatePromptFavoriteSchema = z
    .object({
        isFavorite: z.boolean(),
    })
    .strict();

// List, search, filter, sort, and paginate saved prompts.
export const listPromptsSchema = z
    .object({
        search: z
            .string()
            .trim()
            .max(100, "Search cannot exceed 100 characters.")
            .optional(),

        category: z
            .enum(PROMPT_CATEGORIES)
            .optional(),

        favorite: z
            .enum(["true", "false"])
            .optional(),

        collectionId: objectIdSchema.optional(),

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
            .enum([
                "newest",
                "oldest",
                "updated",
                "title_asc",
                "title_desc",
            ])
            .default("updated"),
    })
    .strict();

// Validate prompt ID route parameters.
export const promptIdParamSchema = z
    .object({
        promptId: objectIdSchema,
    })
    .strict();

// Validate version history query parameters.
export const listPromptVersionsSchema = z
    .object({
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
            .default(20),

        sort: z
            .enum(["newest", "oldest"])
            .default("newest"),
    })
    .strict();

// Restore a previous prompt version.
export const restorePromptVersionSchema = z
    .object({
        versionNumber: z.coerce
            .number()
            .int()
            .min(1, "Version number must be at least 1."),

        changeNote: z
            .string()
            .trim()
            .max(500, "Change note cannot exceed 500 characters.")
            .optional()
            .default(""),
    })
    .strict();
