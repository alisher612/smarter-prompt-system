import promptTemplateService from "../services/promptTemplateService.js";
import {
  listPromptTemplatesSchema,
  promptTemplateSlugSchema,
} from "../validators/promptTemplateValidator.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

// Validate URL slug parameters.
const getValidatedSlug = (value) => {
  const result = promptTemplateSlugSchema.safeParse({
    slug: value,
  });

  if (!result.success) {
    throw new ApiError(
      400,
      "Invalid prompt template slug.",
      result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }))
    );
  }

  return result.data.slug;
};

// Create a new prompt template.
const createTemplate = asyncHandler(async (req, res) => {
  const template = await promptTemplateService.createTemplate(
    req.body,
    req.user.userId
  );

  res.status(201).json(
    new ApiResponse(
      201,
      { template },
      "Prompt template created successfully."
    )
  );
});

// Get templates with search, filtering, sorting, and pagination.
const getTemplates = asyncHandler(async (req, res) => {
  const queryResult = listPromptTemplatesSchema.safeParse(req.query);

  if (!queryResult.success) {
    throw new ApiError(
      400,
      "Query validation failed.",
      queryResult.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }))
    );
  }

  const result = await promptTemplateService.getTemplates({
    ...queryResult.data,
    userRole: req.user.role,
  });

  res.status(200).json(
    new ApiResponse(
      200,
      result,
      "Prompt templates retrieved successfully."
    )
  );
});

// Get one prompt template by slug.
const getTemplateBySlug = asyncHandler(async (req, res) => {
  const slug = getValidatedSlug(req.params.slug);

  const template = await promptTemplateService.getTemplateBySlug(
    slug,
    req.user.role
  );

  res.status(200).json(
    new ApiResponse(
      200,
      { template },
      "Prompt template retrieved successfully."
    )
  );
});

// Update an existing prompt template.
const updateTemplate = asyncHandler(async (req, res) => {
  const slug = getValidatedSlug(req.params.slug);

  const template = await promptTemplateService.updateTemplate(
    slug,
    req.body
  );

  res.status(200).json(
    new ApiResponse(
      200,
      { template },
      "Prompt template updated successfully."
    )
  );
});

// Delete an existing prompt template.
const deleteTemplate = asyncHandler(async (req, res) => {
  const slug = getValidatedSlug(req.params.slug);

  const result = await promptTemplateService.deleteTemplate(slug);

  res.status(200).json(
    new ApiResponse(
      200,
      result,
      "Prompt template deleted successfully."
    )
  );
});

// Use a published template by supplying its variable values.
const useTemplate = asyncHandler(async (req, res) => {
  const slug = getValidatedSlug(req.params.slug);

  if (
    !req.body ||
    typeof req.body !== "object" ||
    Array.isArray(req.body)
  ) {
    throw new ApiError(400, "Request body must be an object.");
  }

  const unexpectedFields = Object.keys(req.body).filter(
    (key) => key !== "values"
  );

  if (unexpectedFields.length > 0) {
    throw new ApiError(
      400,
      "Only the values field is allowed in the request body."
    );
  }

  const values = req.body.values ?? {};

  const result = await promptTemplateService.useTemplate(slug, values);

  res.status(200).json(
    new ApiResponse(
      200,
      result,
      "Prompt template processed successfully."
    )
  );
});

const promptTemplateController = {
  createTemplate,
  getTemplates,
  getTemplateBySlug,
  updateTemplate,
  deleteTemplate,
  useTemplate,
};

export default promptTemplateController;