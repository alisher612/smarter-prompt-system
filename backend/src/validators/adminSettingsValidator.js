import { z } from "zod";

const platformNameSchema = z
    .string()
    .trim()
    .min(2, "Platform name must contain at least 2 characters.")
    .max(100, "Platform name cannot exceed 100 characters.");

const platformDescriptionSchema = z
    .string()
    .trim()
    .max(500, "Platform description cannot exceed 500 characters.");

export const updatePlatformSettingsSchema = z
    .object({
        platformName: platformNameSchema.optional(),

        platformDescription: platformDescriptionSchema.optional(),

        maintenanceMode: z.boolean().optional(),

        registrationEnabled: z.boolean().optional(),

        defaultAiModel: z
            .enum(["gemini-3.5-flash-lite"])
            .optional(),

        dailyAiRequestLimit: z
            .number()
            .int()
            .min(1)
            .max(10000)
            .optional(),

        maxPromptLength: z
            .number()
            .int()
            .min(100)
            .max(50000)
            .optional(),
    })
    .strict()
    .refine(
        (data) => Object.keys(data).length > 0,
        "At least one settings field must be provided."
    );
