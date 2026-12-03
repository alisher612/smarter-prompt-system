
import mongoose from "mongoose";

import Collection from "../models/Collection.js";
import Prompt from "../models/Prompt.js";
import ApiError from "../utils/ApiError.js";

// Escape special regex characters in search input.
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Convert MongoDB duplicate key errors into API errors.
const handleDuplicateCollectionName = (error) => {
  if (error.code === 11000) {
    throw new ApiError(
      409,
      "A collection with this name already exists."
    );
  }

  throw error;
};

// Create a collection for the authenticated user.
const createCollection = async (collectionData, userId) => {
  try {
    const collection = await Collection.create({
      ...collectionData,
      user: userId,
    });

    return collection.toObject();
  } catch (error) {
    handleDuplicateCollectionName(error);
  }
};

// Get collections with search, sorting, and pagination.
const getCollections = async ({
  userId,
  search,
  page = 1,
  limit = 12,
  sort = "newest",
}) => {
  const filter = {
    user: userId,
  };

  if (search) {
    const searchRegex = new RegExp(
      escapeRegex(search),
      "i"
    );

    filter.$or = [
      { name: searchRegex },
      { description: searchRegex },
    ];
  }

  const sortOptions = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    name_asc: { name: 1 },
    name_desc: { name: -1 },
  };

  const skip = (page - 1) * limit;

  const [collections, total] = await Promise.all([
    Collection.find(filter)
      .select("-__v")
      .sort(sortOptions[sort] || sortOptions.newest)
      .skip(skip)
      .limit(limit)
      .lean(),

    Collection.countDocuments(filter),
  ]);

  return {
    collections,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
};

// Retrieve one collection belonging to the requesting user.
const getCollectionById = async (collectionId, userId) => {
  const collection = await Collection.findOne({
    _id: collectionId,
    user: userId,
  })
    .select("-__v")
    .lean();

  if (!collection) {
    throw new ApiError(404, "Collection not found.");
  }

  return collection;
};

// Update an owned collection.
const updateCollection = async (
  collectionId,
  updateData,
  userId
) => {
  try {
    const collection = await Collection.findOneAndUpdate(
      {
        _id: collectionId,
        user: userId,
      },
      {
        $set: updateData,
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    )
      .select("-__v")
      .lean();

    if (!collection) {
      throw new ApiError(404, "Collection not found.");
    }

    return collection;
  } catch (error) {
    handleDuplicateCollectionName(error);
  }
};

// Delete a collection and detach its prompts atomically.
const deleteCollection = async (collectionId, userId) => {
  const session = await mongoose.startSession();

  let deletedCollection;

  try {
    await session.withTransaction(async () => {
      deletedCollection = await Collection.findOneAndDelete(
        {
          _id: collectionId,
          user: userId,
        },
        { session }
      );

      if (!deletedCollection) {
        throw new ApiError(404, "Collection not found.");
      }

      // Preserve prompts while removing their collection reference.
      await Prompt.updateMany(
        {
          collectionId,
          user: userId,
        },
        {
          $set: {
            collectionId: null,
          },
        },
        { session }
      );
    });

    return {
      deleted: true,
      collectionId: deletedCollection._id,
      name: deletedCollection.name,
    };
  } finally {
    await session.endSession();
  }
};

const collectionService = {
  createCollection,
  getCollections,
  getCollectionById,
  updateCollection,
  deleteCollection,
};

export default collectionService;
