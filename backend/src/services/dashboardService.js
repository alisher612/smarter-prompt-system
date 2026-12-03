
import Prompt from "../models/Prompt.js";
import PromptVersion from "../models/PromptVersion.js";
import Collection from "../models/Collection.js";

import { PROMPT_CATEGORIES } from "../constants/app.constants.js";
import mongoose from "mongoose";

// Retrieve summary statistics for the authenticated user.
const getOverview = async (userId) => {
  const [
    totalPrompts,
    favoritePrompts,
    totalCollections,
    totalVersions,
  ] = await Promise.all([
    Prompt.countDocuments({ user: userId }),

    Prompt.countDocuments({
      user: userId,
      isFavorite: true,
    }),

    Collection.countDocuments({ user: userId }),

    PromptVersion.countDocuments({ user: userId }),
  ]);

  return {
    totalPrompts,
    favoritePrompts,
    totalCollections,
    totalVersions,
  };
};

const getCategoryBreakdown = async (userId) => {
  const categoryCounts = await Prompt.aggregate([
    {
      $match: {
        user: new mongoose.Types.ObjectId(userId),
      },
    },
    {
      $group: {
        _id: "$category",
        count: { $sum: 1 },
      },
    },
  ]);

  const countMap = new Map(
    categoryCounts.map((item) => [item._id, item.count])
  );

  return PROMPT_CATEGORIES.map((category) => ({
    category,
    count: countMap.get(category) || 0,
  }));
};

// Retrieve the five most recently updated prompts.
const getRecentPrompts = async (userId) => {
  const prompts = await Prompt.find({
    user: userId,
  })
    .select(
      "title description category currentVersion isFavorite collectionId createdAt updatedAt"
    )
    .sort({ updatedAt: -1 })
    .limit(5)
    .populate("collectionId", "name color")
    .lean();

  return prompts;
};

// Retrieve the ten most recent prompt-version events.
const getRecentActivity = async (userId) => {
  const activities = await PromptVersion.find({
    user: userId,
  })
    .select(
      "prompt versionNumber source changeNote createdAt"
    )
    .sort({ createdAt: -1 })
    .limit(10)
    .populate("prompt", "title")
    .lean();

  return activities;
};

const dashboardService = {
  getOverview,
  getCategoryBreakdown,
  getRecentPrompts,
  getRecentActivity,
};

export default dashboardService;
