import adminSettingsService from "../services/adminSettingsService.js";
import ApiError from "./ApiError.js";

// Read the current platform limit from Admin Settings.
export const getMaxPromptLength = async () => {
    const settings = await adminSettingsService.getSettings();

    return settings.maxPromptLength;
};

// Validate one prompt string against the current platform limit.
export const assertPromptLength = async (
    value,
    fieldName = "Prompt",
    maxLength
) => {
    const limit = maxLength ?? await getMaxPromptLength();

    if (typeof value === "string" && value.length > limit) {
        throw new ApiError(
            400,
            `${fieldName} cannot exceed ${limit.toLocaleString()} characters.`,
            [
                {
                    field: fieldName,
                    message: `Maximum allowed length is ${limit.toLocaleString()} characters.`,
                },
            ]
        );
    }
};

// Validate the combined length of multiple user-supplied fields.
export const assertCombinedPromptLength = async (
    values,
    fieldName = "Prompt requirements"
) => {
    const limit = await getMaxPromptLength();

    const totalLength = Object.values(values)
        .filter((value) => typeof value === "string")
        .reduce((total, value) => total + value.length, 0);

    if (totalLength > limit) {
        throw new ApiError(
            400,
            `${fieldName} cannot exceed ${limit.toLocaleString()} characters in total.`,
            [
                {
                    field: fieldName,
                    message: `Combined length is ${totalLength.toLocaleString()} characters. Maximum allowed length is ${limit.toLocaleString()} characters.`,
                },
            ]
        );
    }
};
