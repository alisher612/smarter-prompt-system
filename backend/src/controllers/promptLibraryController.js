
import promptLibraryService from "../services/promptLibraryService.js";

import {
  listPromptsSchema,
  promptIdParamSchema,
  listPromptVersionsSchema,
  restorePromptVersionSchema,
} from "../validators/promptValidator.js";

import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

// Validate prompt ID route parameters.
const getValidatedPromptId = (value) => {
  const result = promptIdParamSchema.safeParse({
    promptId: value,
  });

  if (!result.success) {
    throw new ApiError(
      400,
      "Invalid prompt ID.",
      result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }))
    );
  }

  return result.data.promptId;
};

// Validate query parameters.
const getValidatedQuery = (schema, query) => {
  const result = schema.safeParse(query);

  if (!result.success) {
    throw new ApiError(
      400,
      "Query validation failed.",
      result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }))
    );
  }

  return result.data;
};

// Create a saved prompt.
const createPrompt = asyncHandler(async (req, res) => {
  const result = await promptLibraryService.createPrompt(
    req.body,
    req.user.userId
  );

  res.status(201).json(
    new ApiResponse(
      201,
      result,
      "Prompt saved successfully."
    )
  );
});

// Get saved prompts with search, filtering, sorting, and pagination.
const getPrompts = asyncHandler(async (req, res) => {
  const query = getValidatedQuery(
    listPromptsSchema,
    req.query
  );

  const result = await promptLibraryService.getPrompts({
    ...query,
    userId: req.user.userId,
  });

  res.status(200).json(
    new ApiResponse(
      200,
      result,
      "Saved prompts retrieved successfully."
    )
  );
});

// Get one saved prompt.
const getPromptById = asyncHandler(async (req, res) => {
  const promptId = getValidatedPromptId(req.params.promptId);

  const prompt = await promptLibraryService.getPromptById(
    promptId,
    req.user.userId
  );

  res.status(200).json(
    new ApiResponse(
      200,
      { prompt },
      "Prompt retrieved successfully."
    )
  );
});

// Update prompt metadata without creating a new version.
const updatePromptMetadata = asyncHandler(async (req, res) => {
  const promptId = getValidatedPromptId(req.params.promptId);

  const prompt = await promptLibraryService.updatePromptMetadata(
    promptId,
    req.body,
    req.user.userId
  );

  res.status(200).json(
    new ApiResponse(
      200,
      { prompt },
      "Prompt metadata updated successfully."
    )
  );
});

// Update prompt content and create a new immutable version.
const updatePromptContent = asyncHandler(async (req, res) => {
  const promptId = getValidatedPromptId(req.params.promptId);

  const result = await promptLibraryService.updatePromptContent(
    promptId,
    req.body,
    req.user.userId
  );

  res.status(200).json(
    new ApiResponse(
      200,
      result,
      "Prompt content updated and version created successfully."
    )
  );
});

// Update prompt favorite status.
const updatePromptFavorite = asyncHandler(async (req, res) => {
  const promptId = getValidatedPromptId(req.params.promptId);

  const prompt = await promptLibraryService.updatePromptFavorite(
    promptId,
    req.body.isFavorite,
    req.user.userId
  );

  res.status(200).json(
    new ApiResponse(
      200,
      { prompt },
      "Prompt favorite status updated successfully."
    )
  );
});

// Get version history for a saved prompt.
const getPromptVersions = asyncHandler(async (req, res) => {
  const promptId = getValidatedPromptId(req.params.promptId);

  const query = getValidatedQuery(
    listPromptVersionsSchema,
    req.query
  );

  const result = await promptLibraryService.getPromptVersions({
    promptId,
    userId: req.user.userId,
    ...query,
  });

  res.status(200).json(
    new ApiResponse(
      200,
      result,
      "Prompt version history retrieved successfully."
    )
  );
});

// Restore an earlier version by creating a new version.
const restorePromptVersion = asyncHandler(async (req, res) => {
  const promptId = getValidatedPromptId(req.params.promptId);

  const result = restorePromptVersionSchema.safeParse(req.body);

  if (!result.success) {
    throw new ApiError(
      400,
      "Version restore validation failed.",
      result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }))
    );
  }

  const restored = await promptLibraryService.restorePromptVersion(
    promptId,
    result.data.versionNumber,
    result.data.changeNote,
    req.user.userId
  );

  res.status(200).json(
    new ApiResponse(
      200,
      restored,
      "Prompt version restored successfully."
    )
  );
});

// Delete a saved prompt and its version history.
const deletePrompt = asyncHandler(async (req, res) => {
  const promptId = getValidatedPromptId(req.params.promptId);

  const result = await promptLibraryService.deletePrompt(
    promptId,
    req.user.userId
  );

  res.status(200).json(
    new ApiResponse(
      200,
      result,
      "Prompt and its version history deleted successfully."
    )
  );
});

const promptLibraryController = {
  createPrompt,
  getPrompts,
  getPromptById,
  updatePromptMetadata,
  updatePromptContent,
  updatePromptFavorite,
  getPromptVersions,
  restorePromptVersion,
  deletePrompt,
};

export default promptLibraryController;
