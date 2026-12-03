
import mongoose from "mongoose";

import { PROMPT_VERSION_SOURCES } from "../constants/app.constants.js";

const promptVersionSchema = new mongoose.Schema(
  {
    // Parent prompt reference.
    prompt: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Prompt",
      required: [true, "Parent prompt is required."],
      index: true,
    },

    // User who owns this version.
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Version owner is required."],
      index: true,
    },

    // Sequential version number for this prompt.
    versionNumber: {
      type: Number,
      required: [true, "Version number is required."],
      min: [1, "Version number must be at least 1."],
      validate: {
        validator: Number.isInteger,
        message: "Version number must be an integer.",
      },
    },

    // Immutable snapshot of prompt content.
    content: {
      type: String,
      required: [true, "Version content is required."],
      trim: true,
      minlength: [1, "Version content cannot be empty."],
      maxlength: [
        20000,
        "Version content cannot exceed 20,000 characters.",
      ],
    },

    // How this version was created.
    source: {
      type: String,
      enum: Object.values(PROMPT_VERSION_SOURCES),
      default: PROMPT_VERSION_SOURCES.ORIGINAL,
    },

    // Optional explanation of the change.
    changeNote: {
      type: String,
      trim: true,
      maxlength: [
        500,
        "Change note cannot exceed 500 characters.",
      ],
      default: "",
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
  }
);

// Prevent duplicate version numbers for the same prompt.
promptVersionSchema.index(
  { prompt: 1, versionNumber: 1 },
  { unique: true }
);

// Efficient chronological version history queries.
promptVersionSchema.index({
  prompt: 1,
  user: 1,
  createdAt: -1,
});

const PromptVersion = mongoose.model(
  "PromptVersion",
  promptVersionSchema
);

export default PromptVersion;
