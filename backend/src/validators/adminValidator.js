
import { z } from "zod";

import {
    USER_ROLES,
    PROMPT_CATEGORIES,
} from "../constants/app.constants.js";

// Reusable MongoDB ObjectId validation.
const objectIdSchema = z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "A valid ID is required.");

// List, search, filter, sort, and paginate platform users.
export const listAdminUsersSchema = z
    .object({
        search: z.string().trim().max(100).optional(),

        role: z.enum(Object.values(USER_ROLES)).optional(),

        status: z.enum(["active", "inactive"]).optional(),

        page: z.coerce.number().int().min(1).default(1),

        limit: z.coerce.number().int().min(1).max(50).default(12),

        sort: z.enum([
            "newest",
            "oldest",
            "name_asc",
            "name_desc",
        ]).default("newest"),
    })
    .strict();

// Validate user ID route parameters.
export const adminUserIdParamSchema = z
    .object({
        userId: objectIdSchema,
    })
    .strict();

// Activate or deactivate a user account.
export const updateUserStatusSchema = z
    .object({
        isActive: z.boolean(),
    })
    .strict();

// Change a user's platform role.
export const updateUserRoleSchema = z
    .object({
        role: z.enum(Object.values(USER_ROLES)),
    })
    .strict();

// Shared analytics period.
export const adminAnalyticsQuerySchema = z
    .object({
        days: z.coerce
            .number()
            .int()
            .refine(
                (value) => [7, 30, 90, 365].includes(value),
                "Analytics period must be 7, 30, 90, or 365 days."
            )
            .default(30),
    })
    .strict();

// Search, filter, sort, and paginate platform-wide prompts.
export const listAdminPromptsSchema = z
    .object({
        search: z.string().trim().max(100).optional(),

        category: z.enum(PROMPT_CATEGORIES).optional(),

        page: z.coerce.number().int().min(1).default(1),

        limit: z.coerce.number().int().min(1).max(50).default(12),

        sort: z.enum([
            "newest",
            "oldest",
            "title_asc",
            "title_desc",
        ]).default("newest"),
    })
    .strict();

// Validate prompt ID route parameters.
export const adminPromptIdParamSchema = z
    .object({
        promptId: objectIdSchema,
    })
    .strict();
