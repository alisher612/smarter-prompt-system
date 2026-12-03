
import mongoose from "mongoose";

import { PROMPT_CATEGORIES } from "../constants/app.constants.js";

const templateVariableSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Variable name is required."],
      trim: true,
      lowercase: true,
      match: [
        /^[a-z][a-z0-9_]*$/,
        "Variable name must start with a letter and contain only letters, numbers, and underscores.",
      ],
    },

    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },

    required: {
      type: Boolean,
      default: true,
    },

    defaultValue: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
  },
  {
    _id: false,
  }
);

const promptTemplateSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Template title is required."],
      trim: true,
      minlength: [3, "Title must contain at least 3 characters."],
      maxlength: [100, "Title cannot exceed 100 characters."],
    },

    slug: {
      type: String,
      required: [true, "Template slug is required."],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Slug must contain lowercase letters, numbers, and hyphens only.",
      ],
      maxlength: 120,
    },

    description: {
      type: String,
      required: [true, "Template description is required."],
      trim: true,
      minlength: [10, "Description must contain at least 10 characters."],
      maxlength: [500, "Description cannot exceed 500 characters."],
    },

    category: {
      type: String,
      required: [true, "Template category is required."],
      enum: {
        values: PROMPT_CATEGORIES,
        message: "Invalid prompt template category.",
      },
      default: "general",
    },

    promptTemplate: {
      type: String,
      required: [true, "Prompt template content is required."],
      trim: true,
      minlength: [10, "Prompt template must contain at least 10 characters."],
      maxlength: [
        20000,
        "Prompt template cannot exceed 20,000 characters.",
      ],
    },

    variables: {
      type: [templateVariableSchema],
      default: [],
      validate: {
        validator: (variables) => variables.length <= 20,
        message: "A template cannot contain more than 20 variables.",
      },
    },

    tags: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
          maxlength: 30,
        },
      ],
      default: [],
      validate: {
        validator: (tags) => tags.length <= 10,
        message: "A template cannot contain more than 10 tags.",
      },
    },

    status: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
    },

    isFeatured: {
      type: Boolean,
      default: false,
    },

    usageCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Template creator is required."],
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate variable names within a template.
promptTemplateSchema.path("variables").validate(
  (variables) => {
    const names = variables.map((variable) => variable.name);

    return new Set(names).size === names.length;
  },
  "Variable names must be unique within a template."
);

// Indexes for template discovery and filtering.
promptTemplateSchema.index({
  status: 1,
  category: 1,
  isFeatured: -1,
  createdAt: -1,
});

promptTemplateSchema.index({
  title: "text",
  description: "text",
  tags: "text",
});

const PromptTemplate = mongoose.model(
  "PromptTemplate",
  promptTemplateSchema
);

export default PromptTemplate;
