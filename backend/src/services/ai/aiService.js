
import gemini from "./providers/gemini.js";
import env from "../../config/env.js";
import ApiError from "../../utils/ApiError.js";
import aiUsageService from "../aiUsageService.js";

const generateResponse = async ({
  prompt,
  userId,
  temperature = 0.7,
  maxOutputTokens = 2048,
}) => {
  if (typeof prompt !== "string" || !prompt.trim()) {
    throw new ApiError(400, "Prompt cannot be empty.");
  }

  if (!userId) {
    throw new ApiError(401, "Authentication required for AI generation.");
  }

  const reservation = await aiUsageService.reserveRequest(userId);

  try {
    const response = await gemini.models.generateContent({
      model: env.GEMINI_MODEL,
      contents: prompt.trim(),
      config: { temperature, maxOutputTokens },
    });

    const text = response.text;

    if (!text || !text.trim()) {
      throw new ApiError(502, "Gemini returned an empty response.");
    }

    return {
      text: text.trim(),
      model: env.GEMINI_MODEL,
      usage: response.usageMetadata || null,
    };
  } catch (error) {
    await aiUsageService.releaseRequest(userId, reservation.dateKey);

    if (error instanceof ApiError) {
      throw error;
    }

    console.error("Gemini API error:", error.message);

    throw new ApiError(
      502,
      "Unable to generate an AI response. Please try again."
    );
  }
};

const aiService = { generateResponse };

export default aiService;
