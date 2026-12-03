
import { z } from "zod";

const evaluationCriteriaSchema = z
  .object({
    relevance: z.number().min(1).max(10),
    clarity: z.number().min(1).max(10),
    completeness: z.number().min(1).max(10),
    structure: z.number().min(1).max(10),
    accuracy: z.number().min(1).max(10),
  })
  .strict();

const responseEvaluationSchema = z
  .object({
    overallScore: z.number().min(1).max(10),

    criteria: evaluationCriteriaSchema,

    strengths: z
      .array(z.string().trim().min(1).max(500))
      .min(1)
      .max(6),

    weaknesses: z
      .array(z.string().trim().min(1).max(500))
      .min(1)
      .max(6),
  })
  .strict();

export const promptEvaluationSchema = z
  .object({
    originalEvaluation: responseEvaluationSchema,

    optimizedEvaluation: responseEvaluationSchema,

    comparison: z
      .object({
        summary: z.string().trim().min(1).max(2000),

        recommendation: z.enum([
          "original",
          "optimized",
          "equal",
        ]),

        reason: z.string().trim().min(1).max(2000),
      })
      .strict(),
  })
  .strict();
