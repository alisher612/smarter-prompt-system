
import promptOptimizerService from "../services/promptOptimizerService.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

const optimizePrompt = asyncHandler(async (req, res) => {
  const result = await promptOptimizerService.optimizePrompt({
    ...req.body,
    userId: req.user.userId,
  });

  res.status(200).json(
    new ApiResponse(
      200,
      {
        originalPrompt: result.originalPrompt,
        optimizedPrompt: result.optimizedPrompt,
        optimizationGoal: result.optimizationGoal,
        model: result.model,
        usage: result.usage,
      },
      "Prompt optimized successfully."
    )
  );
});

const promptOptimizerController = {
  optimizePrompt,
};

export default promptOptimizerController;
