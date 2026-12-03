
import promptBuilderService from "../services/promptBuilderService.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

const buildPrompt = asyncHandler(async (req, res) => {
  const result = await promptBuilderService.buildPrompt({
    ...req.body,
    userId: req.user.userId,
  });

  res.status(200).json(
    new ApiResponse(
      200,
      {
        generatedPrompt: result.generatedPrompt,
        model: result.model,
        usage: result.usage,
      },
      "Prompt generated successfully."
    )
  );
});

const promptBuilderController = {
  buildPrompt,
};

export default promptBuilderController;
