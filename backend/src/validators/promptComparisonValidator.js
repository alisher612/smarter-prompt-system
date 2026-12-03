
import { z } from "zod";


export const comparePromptsSchema = z
  .object({
    originalPrompt: z
      .string()
      .trim()
      .min(10, "Original prompt must contain at least 10 characters.")
      .max(50000, "Original prompt cannot exceed 50,000 characters."),

    optimizedPrompt: z
      .string()
      .trim()
      .min(10, "Optimized prompt must contain at least 10 characters.")
      .max(50000, "Optimized prompt cannot exceed 50,000 characters."),

    temperature: z
      .number()
      .min(0)
      .max(2)
      .default(0.7),

    maxOutputTokens: z
      .number()
      .int()
      .min(128)
      .max(8192)
      .default(2048),
  })
  .strict();
