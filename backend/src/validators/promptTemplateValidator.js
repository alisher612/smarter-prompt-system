
import { z } from "zod";

import { PROMPT_CATEGORIES } from "../constants/app.constants.js";

// Reusable template variable validation
const templateVariableSchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(1, "Variable name is required.")
            .max(50, "Variable name cannot exceed 50 characters.")
            .regex(
                /^[a-z][a-z0-9_]*$/,
                "Variable names must start with a lowercase letter and contain only lowercase letters, numbers, and underscores."
            ),

        description: z
            .string()
            .trim()
            .max(300, "Variable description cannot exceed 300 characters.")
            .optional()
            .default(""),

        required: z.boolean().optional().default(true),

        defaultValue: z
            .string()
            .max(2000, "Default value cannot exceed 2000 characters.")
            .optional()
            .default(""),
    })
    .strict();

// Shared template fields
const promptTemplateFields = {
    title: z
        .string()
        .trim()
        .min(3, "Title must contain at least 3 characters.")
        .max(100, "Title cannot exceed 100 characters."),

    slug: z
        .string()
        .trim()
        .toLowerCase()
        .min(3, "Slug must contain at least 3 characters.")
        .max(120, "Slug cannot exceed 120 characters.")
        .regex(
            /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
            "Slug must contain lowercase letters, numbers, and single hyphens."
        ),

    description: z
        .string()
        .trim()
        .min(10, "Description must contain at least 10 characters.")
        .max(500, "Description cannot exceed 500 characters."),

    category: z
        .enum(PROMPT_CATEGORIES)
        .default("general"),

    promptTemplate: z
        .string()
        .trim()
        .min(10, "Prompt template must contain at least 10 characters.")
        .max(50000, "Prompt template cannot exceed 50000 characters."),

    variables: z
        .array(templateVariableSchema)
        .max(20, "A template cannot have more than 20 variables.")
        .optional()
        .default([])
        .refine(
            (variables) => {
                const names = variables.map((variable) => variable.name);
                return new Set(names).size === names.length;
            },
            {
                message: "Variable names must be unique.",
            }
        ),

    tags: z
        .array(
            z
                .string()
                .trim()
                .toLowerCase()
                .min(1, "Tags cannot be empty.")
                .max(30, "Each tag cannot exceed 30 characters.")
        )
        .max(10, "A template cannot have more than 10 tags.")
        .optional()
        .default([])
        .refine(
            (tags) => new Set(tags).size === tags.length,
            {
                message: "Tags must be unique.",
            }
        ),

    status: z
        .enum(["draft", "published"])
        .optional()
        .default("draft"),

    isFeatured: z
        .boolean()
        .optional()
        .default(false),
};

// Create template
export const createPromptTemplateSchema = z
    .object(promptTemplateFields)
    .strict();


// Update template
// Defaults are intentionally excluded because updates must only
// contain fields explicitly supplied by the client.
export const updatePromptTemplateSchema = z
    .object({
        title: promptTemplateFields.title.optional(),

        slug: promptTemplateFields.slug.optional(),

        description: promptTemplateFields.description.optional(),

        category: z
            .enum(PROMPT_CATEGORIES)
            .optional(),

        promptTemplate: promptTemplateFields.promptTemplate.optional(),

        variables: z
            .array(templateVariableSchema)
            .max(20, "A template cannot have more than 20 variables.")
            .refine(
                (variables) => {
                    const names = variables.map((variable) => variable.name);
                    return new Set(names).size === names.length;
                },
                {
                    message: "Variable names must be unique.",
                }
            )
            .optional(),

        tags: z
            .array(
                z
                    .string()
                    .trim()
                    .toLowerCase()
                    .min(1, "Tags cannot be empty.")
                    .max(30, "Each tag cannot exceed 30 characters.")
            )
            .max(10, "A template cannot have more than 10 tags.")
            .refine(
                (tags) => new Set(tags).size === tags.length,
                {
                    message: "Tags must be unique.",
                }
            )
            .optional(),

        status: z
            .enum(["draft", "published"])
            .optional(),

        isFeatured: z
            .boolean()
            .optional(),
    })
    .strict()
    .refine(
        (data) => Object.keys(data).length > 0,
        {
            message: "At least one field must be provided for an update.",
        }
    );


// List, search, filter and pagination
export const listPromptTemplatesSchema = z
    .object({
        search: z
            .string()
            .trim()
            .max(100, "Search cannot exceed 100 characters.")
            .optional(),

        category: z
            .enum(PROMPT_CATEGORIES)
            .optional(),

        status: z
            .enum(["draft", "published"])
            .optional(),

        featured: z
            .enum(["true", "false"])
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
            .enum(["newest", "oldest", "popular", "featured"])
            .default("newest"),
    })
    .strict();

// Template slug parameter
export const promptTemplateSlugSchema = z
    .object({
        slug: z
            .string()
            .trim()
            .toLowerCase()
            .min(3)
            .max(120)
            .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    })
    .strict();
