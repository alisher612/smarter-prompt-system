
import { z } from "zod";

export const optimizePromptSchema = z
  .object({
    originalPrompt: z
      .string()
      .trim()
      .min(10, "Original prompt must contain at least 10 characters.")
      .max(50000, "Original prompt cannot exceed 50,000 characters."),

    optimizationGoal: z
      .enum([
        "clarity",
        "specificity",
        "structure",
        "accuracy",
        "overall",
      ])
      .default("overall"),

    additionalInstructions: z
      .string()
      .trim()
      .max(
        3000,
        "Additional instructions cannot exceed 3,000 characters."
      )
      .optional(),
  })
  .strict();
