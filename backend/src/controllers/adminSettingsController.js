import adminSettingsService from "../services/adminSettingsService.js";

import {
    updatePlatformSettingsSchema,
} from "../validators/adminSettingsValidator.js";

import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

const getSettings = asyncHandler(async (req, res) => {
    const settings = await adminSettingsService.getSettings();

    res.status(200).json(
        new ApiResponse(
            200,
            settings,
            "Platform settings retrieved successfully."
        )
    );
});

const updateSettings = asyncHandler(async (req, res) => {
    const result = updatePlatformSettingsSchema.safeParse(req.body);

    if (!result.success) {
        throw new ApiError(
            400,
            "Platform settings validation failed.",
            result.error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message,
            }))
        );
    }

    const settings = await adminSettingsService.updateSettings(
        result.data
    );

    res.status(200).json(
        new ApiResponse(
            200,
            settings,
            "Platform settings updated successfully."
        )
    );
});

const adminSettingsController = {
    getSettings,
    updateSettings,
};

export default adminSettingsController;
