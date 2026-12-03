
import mongoose from "mongoose";

import { PROMPT_CATEGORIES } from "../constants/app.constants.js";

const promptSchema = new mongoose.Schema(
    {
        // User who owns this prompt.
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: [true, "Prompt owner is required."],
            index: true,
        },

        // Display title.
        title: {
            type: String,
            required: [true, "Prompt title is required."],
            trim: true,
            minlength: [3, "Prompt title must contain at least 3 characters."],
            maxlength: [100, "Prompt title cannot exceed 100 characters."],
        },

        // Optional description.
        description: {
            type: String,
            trim: true,
            maxlength: [500, "Description cannot exceed 500 characters."],
            default: "",
        },

        // Prompt category.
        category: {
            type: String,
            enum: PROMPT_CATEGORIES,
            default: "general",
        },

        // Latest prompt content.
        content: {
            type: String,
            required: [true, "Prompt content is required."],
            trim: true,
            minlength: [1, "Prompt content cannot be empty."],
            maxlength: [20000, "Prompt content cannot exceed 20,000 characters."],
        },

        // Latest version number.
        currentVersion: {
            type: Number,
            default: 1,
            min: [1, "Current version must be at least 1."],
            validate: {
                validator: Number.isInteger,
                message: "Current version must be an integer.",
            },
        },

        // Favorite status.
        isFavorite: {
            type: Boolean,
            default: false,
        },

        // Optional collection reference.
        collectionId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Collection",
            default: null,
        },

        // Searchable tags.
        tags: {
            type: [
                {
                    type: String,
                    trim: true,
                    lowercase: true,
                    maxlength: [30, "Each tag cannot exceed 30 characters."],
                },
            ],
            default: [],
            validate: [
                {
                    validator: (tags) => tags.length <= 10,
                    message: "A prompt cannot have more than 10 tags.",
                },
                {
                    validator: (tags) => new Set(tags).size === tags.length,
                    message: "Duplicate tags are not allowed.",
                },
            ],
        },
    },
    {
        timestamps: true,
    }
);

// Efficient user-specific prompt queries.
promptSchema.index({ user: 1, updatedAt: -1 });
promptSchema.index({ user: 1, isFavorite: 1, updatedAt: -1 });
promptSchema.index({ user: 1, collectionId: 1, updatedAt: -1 });

// Full-text search across prompt fields.
promptSchema.index(
    {
        title: "text",
        description: "text",
        content: "text",
        tags: "text",
    },
    {
        weights: {
            title: 10,
            tags: 5,
            description: 3,
            content: 1,
        },
        name: "prompt_text_search",
    }
);

const Prompt = mongoose.model("Prompt", promptSchema);

export default Prompt;
