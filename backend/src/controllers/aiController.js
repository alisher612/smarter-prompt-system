
import aiService from "../services/ai/aiService.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

const generate = asyncHandler(async (req, res) => {
  const {
    prompt,
    temperature,
    maxOutputTokens,
  } = req.body;

  const result = await aiService.generateResponse({
  prompt,
  userId: req.user.userId,
  temperature,
  maxOutputTokens,
});

  res.status(200).json(
    new ApiResponse(
      200,
      {
        response: result.text,
        model: result.model,
        usage: result.usage,
      },
      "AI response generated successfully."
    )
  );
});

const aiController = {
  generate,
};

export default aiController;
