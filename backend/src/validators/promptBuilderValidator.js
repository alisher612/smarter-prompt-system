
import { z } from "zod";

export const buildPromptSchema = z
  .object({
    taskDescription: z
      .string()
      .trim()
      .min(10, "Task description must contain at least 10 characters.")
      .max(5000, "Task description cannot exceed 5,000 characters."),

    context: z
      .string()
      .trim()
      .max(5000, "Context cannot exceed 5,000 characters.")
      .optional(),

    targetAudience: z
      .string()
      .trim()
      .max(500, "Target audience cannot exceed 500 characters.")
      .optional(),

    tone: z
      .string()
      .trim()
      .max(100, "Tone cannot exceed 100 characters.")
      .optional(),

    outputFormat: z
      .string()
      .trim()
      .max(200, "Output format cannot exceed 200 characters.")
      .optional(),

    constraints: z
      .string()
      .trim()
      .max(3000, "Constraints cannot exceed 3,000 characters.")
      .optional(),

    additionalInstructions: z
      .string()
      .trim()
      .max(3000, "Additional instructions cannot exceed 3,000 characters.")
      .optional(),
  })
  .strict();
