
import { z } from "zod";

export const generatePromptSchema = z
  .object({
    prompt: z
      .string()
      .trim()
      .min(1, "Prompt cannot be empty.")
      .max(50000, "Prompt cannot exceed 50,000 characters."),

    temperature: z
      .number()
      .min(0, "Temperature cannot be less than 0.")
      .max(2, "Temperature cannot exceed 2.")
      .optional(),

    maxOutputTokens: z
      .number()
      .int("Maximum output tokens must be an integer.")
      .min(1, "Maximum output tokens must be at least 1.")
      .max(8192, "Maximum output tokens cannot exceed 8192.")
      .optional(),
  })
  .strict();
