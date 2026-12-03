
import mongoose from "mongoose";

import Prompt from "../models/Prompt.js";
import PromptVersion from "../models/PromptVersion.js";
import Collection from "../models/Collection.js";
import ApiError from "../utils/ApiError.js";
import { assertPromptLength } from "../utils/promptLength.js";
import {
  PROMPT_VERSION_SOURCES,
} from "../constants/app.constants.js";

// Escape special regex characters in search input.
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Verify that a collection belongs to the requesting user.
const validateCollectionOwnership = async (
  collectionId,
  userId,
  session
) => {
  if (!collectionId) {
    return;
  }

  const collection = await Collection.findOne({
    _id: collectionId,
    user: userId,
  }).session(session);

  if (!collection) {
    throw new ApiError(
      404,
      "Collection not found or you do not have access to it."
    );
  }
};

// Retrieve an owned prompt with its collection details.
const getOwnedPrompt = async (promptId, userId) => {
  const prompt = await Prompt.findOne({
    _id: promptId,
    user: userId,
  })
    .select("-__v")
    .populate("collectionId", "name color")
    .lean();

  if (!prompt) {
    throw new ApiError(404, "Prompt not found.");
  }

  return prompt;
};

// Create a saved prompt and its initial version atomically.
const createPrompt = async (promptData, userId) => {
  await assertPromptLength(promptData.content, "Prompt content");

  const session = await mongoose.startSession();

  let createdPromptId;

  try {
    await session.withTransaction(async () => {
      await validateCollectionOwnership(
        promptData.collectionId,
        userId,
        session
      );

      const [prompt] = await Prompt.create(
        [
          {
            title: promptData.title,
            description: promptData.description,
            category: promptData.category,
            content: promptData.content,
            collectionId: promptData.collectionId,
            tags: promptData.tags,
            user: userId,
            currentVersion: 1,
          },
        ],
        { session }
      );

      await PromptVersion.create(
        [
          {
            prompt: prompt._id,
            user: userId,
            versionNumber: 1,
            content: promptData.content,
            source: promptData.source,
            changeNote: promptData.changeNote,
          },
        ],
        { session }
      );

      createdPromptId = prompt._id;
    });

    const prompt = await getOwnedPrompt(
      createdPromptId,
      userId
    );

    return { prompt };
  } finally {
    await session.endSession();
  }
};

// Get saved prompts with search, filtering, sorting, and pagination.
const getPrompts = async ({
  userId,
  search,
  category,
  favorite,
  collectionId,
  page = 1,
  limit = 12,
  sort = "updated",
}) => {
  const filter = {
    user: userId,
  };

  if (category) {
    filter.category = category;
  }

  if (favorite !== undefined) {
    filter.isFavorite = favorite === "true";
  }

  if (collectionId) {
    filter.collectionId = collectionId;
  }

  if (search) {
    const searchRegex = new RegExp(
      escapeRegex(search),
      "i"
    );

    filter.$or = [
      { title: searchRegex },
      { description: searchRegex },
      { content: searchRegex },
      { tags: searchRegex },
    ];
  }

  const sortOptions = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    updated: { updatedAt: -1 },
    title_asc: { title: 1 },
    title_desc: { title: -1 },
  };

  const skip = (page - 1) * limit;

  const [prompts, total] = await Promise.all([
    Prompt.find(filter)
      .select("-__v")
      .populate("collectionId", "name color")
      .sort(sortOptions[sort] || sortOptions.updated)
      .skip(skip)
      .limit(limit)
      .lean(),

    Prompt.countDocuments(filter),
  ]);

  return {
    prompts,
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

// Retrieve one saved prompt belonging to the requesting user.
const getPromptById = async (promptId, userId) => {
  return getOwnedPrompt(promptId, userId);
};

// Update prompt metadata without creating a new version.
const updatePromptMetadata = async (
  promptId,
  updateData,
  userId
) => {
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      // Verify ownership of the collection if it is being changed.
      if (
        Object.prototype.hasOwnProperty.call(
          updateData,
          "collectionId"
        )
      ) {
        await validateCollectionOwnership(
          updateData.collectionId,
          userId,
          session
        );
      }

      const updatedPrompt = await Prompt.findOneAndUpdate(
        {
          _id: promptId,
          user: userId,
        },
        {
          $set: updateData,
        },
        {
          returnDocument: "after",
          runValidators: true,
          session,
        }
      );

      if (!updatedPrompt) {
        throw new ApiError(404, "Prompt not found.");
      }
    });

    return await getOwnedPrompt(promptId, userId);
  } finally {
    await session.endSession();
  }
};

// Update prompt content and create a new immutable version.
const updatePromptContent = async (
  promptId,
  updateData,
  userId
) => {
  await assertPromptLength(updateData.content, "Prompt content");

  const session = await mongoose.startSession();

  let nextVersion;

  try {
    await session.withTransaction(async () => {
      // Find the current prompt using the active transaction.
      const currentPrompt = await Prompt.findOne({
        _id: promptId,
        user: userId,
      }).session(session);

      if (!currentPrompt) {
        throw new ApiError(404, "Prompt not found.");
      }


      const previousVersion = currentPrompt.currentVersion;
      nextVersion = previousVersion + 1;

      // Optimistic concurrency control:
      // Update only if the current version has not changed.
      const updatedPrompt = await Prompt.findOneAndUpdate(
        {
          _id: promptId,
          user: userId,
          currentVersion: previousVersion,
        },
        {
          $set: {
            content: updateData.content,
          },
          $inc: {
            currentVersion: 1,
          },
        },
        {
          returnDocument: "after",
          runValidators: true,
          session,
        }
      );

      if (!updatedPrompt) {
        throw new ApiError(
          409,
          "Prompt was modified by another request. Please refresh and try again."
        );
      }

      // Save the new immutable snapshot.
      await PromptVersion.create(
        [
          {
            prompt: promptId,
            user: userId,
            versionNumber: nextVersion,
            content: updateData.content,
            source: updateData.source,
            changeNote: updateData.changeNote,
          },
        ],
        { session }
      );
    });

    const [prompt, version] = await Promise.all([
      getOwnedPrompt(promptId, userId),

      PromptVersion.findOne({
        prompt: promptId,
        user: userId,
        versionNumber: nextVersion,
      }).lean(),
    ]);

    return {
      prompt,
      version,
    };
  } finally {
    await session.endSession();
  }
};

// Get version history for a prompt with pagination and sorting.
const getPromptVersions = async ({
  promptId,
  userId,
  page = 1,
  limit = 20,
  sort = "newest",
}) => {
  // Verify that the prompt belongs to the requesting user.
  const prompt = await Prompt.findOne({
    _id: promptId,
    user: userId,
  })
    .select("_id")
    .lean();

  if (!prompt) {
    throw new ApiError(404, "Prompt not found.");
  }

  const filter = {
    prompt: promptId,
    user: userId,
  };

  const sortOptions = {
    newest: { versionNumber: -1 },
    oldest: { versionNumber: 1 },
  };

  const skip = (page - 1) * limit;

  const [versions, total] = await Promise.all([
    PromptVersion.find(filter)
      .select("-__v")
      .sort(sortOptions[sort] || sortOptions.newest)
      .skip(skip)
      .limit(limit)
      .lean(),

    PromptVersion.countDocuments(filter),
  ]);

  return {
    versions,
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


// Restore an earlier version by creating a new immutable snapshot.
const restorePromptVersion = async (
  promptId,
  versionNumber,
  changeNote,
  userId
) => {
  const session = await mongoose.startSession();

  let nextVersion;

  try {
    await session.withTransaction(async () => {
      // Find the owned prompt inside the transaction.
      const currentPrompt = await Prompt.findOne({
        _id: promptId,
        user: userId,
      }).session(session);

      if (!currentPrompt) {
        throw new ApiError(404, "Prompt not found.");
      }

      // Find the requested historical version.
      const targetVersion = await PromptVersion.findOne({
        prompt: promptId,
        user: userId,
        versionNumber,
      }).session(session);

      if (!targetVersion) {
        throw new ApiError(404, "Prompt version not found.");
      }

      await assertPromptLength(targetVersion.content, "Restored prompt content");

      const previousVersion = currentPrompt.currentVersion;
      nextVersion = previousVersion + 1;

      // Update the prompt using optimistic concurrency control.
      const updatedPrompt = await Prompt.findOneAndUpdate(
        {
          _id: promptId,
          user: userId,
          currentVersion: previousVersion,
        },
        {
          $set: {
            content: targetVersion.content,
          },
          $inc: {
            currentVersion: 1,
          },
        },
        {
          returnDocument: "after",
          runValidators: true,
          session,
        }
      );

      if (!updatedPrompt) {
        throw new ApiError(
          409,
          "Prompt was modified by another request. Please refresh and try again."
        );
      }

      // Create a NEW version instead of modifying history.
      await PromptVersion.create(
        [
          {
            prompt: promptId,
            user: userId,
            versionNumber: nextVersion,
            content: targetVersion.content,
            source: PROMPT_VERSION_SOURCES.RESTORED,
            changeNote:
              changeNote ||
              `Restored from version ${versionNumber}.`,
          },
        ],
        { session }
      );
    });

    const [prompt, version] = await Promise.all([
      getOwnedPrompt(promptId, userId),

      PromptVersion.findOne({
        prompt: promptId,
        user: userId,
        versionNumber: nextVersion,
      })
        .select("-__v")
        .lean(),
    ]);

    return {
      prompt,
      version,
    };
  } finally {
    await session.endSession();
  }
};

// Update the favorite status of an owned prompt.
const updatePromptFavorite = async (
  promptId,
  isFavorite,
  userId
) => {
  const prompt = await Prompt.findOneAndUpdate(
    {
      _id: promptId,
      user: userId,
    },
    {
      $set: {
        isFavorite,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    }
  )
    .select("-__v")
    .populate("collectionId", "name color")
    .lean();

  if (!prompt) {
    throw new ApiError(404, "Prompt not found.");
  }

  return prompt;
};

// Delete a prompt and its version history atomically.
const deletePrompt = async (promptId, userId) => {
  const session = await mongoose.startSession();

  let deletedPrompt;

  try {
    await session.withTransaction(async () => {
      deletedPrompt = await Prompt.findOneAndDelete(
        {
          _id: promptId,
          user: userId,
        },
        { session }
      );

      if (!deletedPrompt) {
        throw new ApiError(404, "Prompt not found.");
      }

      await PromptVersion.deleteMany(
        {
          prompt: promptId,
          user: userId,
        },
        { session }
      );
    });

    return {
      deleted: true,
      promptId: deletedPrompt._id,
      title: deletedPrompt.title,
    };
  } finally {
    await session.endSession();
  }
};

const promptLibraryService = {
  createPrompt,
  getPrompts,
  getPromptById,
  updatePromptMetadata,
  updatePromptContent,
  getPromptVersions,
  restorePromptVersion,
  updatePromptFavorite,
  deletePrompt,
};

export default promptLibraryService;
