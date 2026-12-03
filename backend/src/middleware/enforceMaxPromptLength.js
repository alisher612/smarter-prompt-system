import adminSettingsService from "../services/adminSettingsService.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

// Enforce the configured limit on selected request body fields.
const enforceMaxPromptLength = (...fields) =>
    asyncHandler(async (req, res, next) => {
        const settings = await adminSettingsService.getSettings();
        const limit = settings.maxPromptLength;

        for (const field of fields) {
            const value = req.body?.[field];

            if (
                typeof value === "string" &&
                value.length > limit
            ) {
                throw new ApiError(
                    400,
                    `${field} cannot exceed ${limit.toLocaleString()} characters.`,
                    [
                        {
                            field,
                            message: `Maximum allowed length is ${limit.toLocaleString()} characters.`,
                        },
                    ]
                );
            }
        }

        next();
    });

export default enforceMaxPromptLength;
