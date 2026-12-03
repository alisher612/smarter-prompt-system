
import PlatformSettings from "../models/PlatformSettings.js";

const DEFAULT_SETTINGS = {
    settingsKey: "platform",
    platformName: "Smarter Prompt System",
    platformDescription:
        "An intelligent platform for building, optimizing, and managing AI prompts.",
    maintenanceMode: false,
    registrationEnabled: true,
    defaultAiModel: "gemini-3.5-flash-lite",
    dailyAiRequestLimit: 100,
    maxPromptLength: 10000,
};

const adminSettingsService = {
    getSettings: async () => {
        const settings = await PlatformSettings.findOneAndUpdate(
            { settingsKey: "platform" },
            {
                $setOnInsert: DEFAULT_SETTINGS,
            },
            {
                returnDocument: "after",
                upsert: true,
                runValidators: true,
                setDefaultsOnInsert: true,
            }
        ).lean();

        return settings;
    },

    updateSettings: async (updates) => {
        // Ensure the singleton settings document exists first.
        await adminSettingsService.getSettings();

        // Update only the supplied fields.
        const settings = await PlatformSettings.findOneAndUpdate(
            { settingsKey: "platform" },
            {
                $set: updates,
            },
            {
                returnDocument: "after",
                runValidators: true,
            }
        ).lean();

        return settings;
    },
};

export default adminSettingsService;
