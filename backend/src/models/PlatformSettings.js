import mongoose from "mongoose";

const platformSettingsSchema = new mongoose.Schema(
    {
        settingsKey: {
            type: String,
            default: "platform",
            unique: true,
            immutable: true,
        },

        platformName: {
            type: String,
            default: "Smarter Prompt System",
            trim: true,
            maxlength: 100,
        },

        platformDescription: {
            type: String,
            default: "An intelligent platform for building, optimizing, and managing AI prompts.",
            trim: true,
            maxlength: 500,
        },

        maintenanceMode: {
            type: Boolean,
            default: false,
        },

        registrationEnabled: {
            type: Boolean,
            default: true,
        },

        defaultAiModel: {
            type: String,
            enum: ["gemini-3.5-flash-lite"],
            default: "gemini-3.5-flash-lite",
        },

        dailyAiRequestLimit: {
            type: Number,
            default: 100,
            min: 1,
            max: 10000,
        },

        maxPromptLength: {
            type: Number,
            default: 10000,
            min: 100,
            max: 50000,
        },
    },
    {
        timestamps: true,
    }
);

const PlatformSettings = mongoose.model(
    "PlatformSettings",
    platformSettingsSchema
);

export default PlatformSettings;
