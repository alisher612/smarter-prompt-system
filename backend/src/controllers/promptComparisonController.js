
import promptComparisonService from "../services/promptComparisonService.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

const comparePrompts = asyncHandler(async (req, res) => {
  const result = await promptComparisonService.comparePrompts({
    ...req.body,
    userId: req.user.userId,
  });

  res.status(200).json(
    new ApiResponse(
      200,
      {
        original: result.original,
        optimized: result.optimized,
        evaluation: result.evaluation,
      },
      "Prompt comparison completed successfully."
    )
  );
});

const promptComparisonController = {
  comparePrompts,
};

export default promptComparisonController;
