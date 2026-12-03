
import collectionService from "../services/collectionService.js";

import {
  createCollectionSchema,
  updateCollectionSchema,
  listCollectionsSchema,
  collectionIdParamSchema,
} from "../validators/collectionValidator.js";

import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

// Validate collection ID route parameters.
const getValidatedCollectionId = (value) => {
  const result = collectionIdParamSchema.safeParse({
    collectionId: value,
  });

  if (!result.success) {
    throw new ApiError(
      400,
      "Invalid collection ID.",
      result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }))
    );
  }

  return result.data.collectionId;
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

// Create a collection for the authenticated user.
const createCollection = asyncHandler(async (req, res) => {
  const result = createCollectionSchema.safeParse(req.body);

  if (!result.success) {
    throw new ApiError(
      400,
      "Collection validation failed.",
      result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }))
    );
  }

  const collection = await collectionService.createCollection(
    result.data,
    req.user.userId
  );

  res.status(201).json(
    new ApiResponse(
      201,
      { collection },
      "Collection created successfully."
    )
  );
});

// Get collections with search, sorting, and pagination.
const getCollections = asyncHandler(async (req, res) => {
  const query = getValidatedQuery(
    listCollectionsSchema,
    req.query
  );

  const result = await collectionService.getCollections({
    ...query,
    userId: req.user.userId,
  });

  res.status(200).json(
    new ApiResponse(
      200,
      result,
      "Collections retrieved successfully."
    )
  );
});

// Get one collection by ID.
const getCollectionById = asyncHandler(async (req, res) => {
  const collectionId = getValidatedCollectionId(
    req.params.collectionId
  );

  const collection = await collectionService.getCollectionById(
    collectionId,
    req.user.userId
  );

  res.status(200).json(
    new ApiResponse(
      200,
      { collection },
      "Collection retrieved successfully."
    )
  );
});

// Update collection metadata.
const updateCollection = asyncHandler(async (req, res) => {
  const collectionId = getValidatedCollectionId(
    req.params.collectionId
  );

  const result = updateCollectionSchema.safeParse(req.body);

  if (!result.success) {
    throw new ApiError(
      400,
      "Collection update validation failed.",
      result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }))
    );
  }

  const collection = await collectionService.updateCollection(
    collectionId,
    result.data,
    req.user.userId
  );

  res.status(200).json(
    new ApiResponse(
      200,
      { collection },
      "Collection updated successfully."
    )
  );
});

// Delete a collection while preserving its prompts.
const deleteCollection = asyncHandler(async (req, res) => {
  const collectionId = getValidatedCollectionId(
    req.params.collectionId
  );

  const result = await collectionService.deleteCollection(
    collectionId,
    req.user.userId
  );

  res.status(200).json(
    new ApiResponse(
      200,
      result,
      "Collection deleted successfully. Its prompts were preserved."
    )
  );
});

const collectionController = {
  createCollection,
  getCollections,
  getCollectionById,
  updateCollection,
  deleteCollection,
};

export default collectionController;
