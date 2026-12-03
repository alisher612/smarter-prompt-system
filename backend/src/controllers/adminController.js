
import adminService from "../services/adminService.js";

import {
    listAdminUsersSchema,
    adminUserIdParamSchema,
    updateUserStatusSchema,
    updateUserRoleSchema,
    adminAnalyticsQuerySchema,
    listAdminPromptsSchema,
    adminPromptIdParamSchema,
} from "../validators/adminValidator.js";

import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

// Validate user ID route parameters.
const getValidatedUserId = (value) => {
    const result = adminUserIdParamSchema.safeParse({
        userId: value,
    });

    if (!result.success) {
        throw new ApiError(
            400,
            "Invalid user ID.",
            result.error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message,
            }))
        );
    }

    return result.data.userId;
};

// Validate prompt ID route parameters.
const getValidatedPromptId = (value) => {
    const result = adminPromptIdParamSchema.safeParse({
        promptId: value,
    });

    if (!result.success) {
        throw new ApiError(
            400,
            "Invalid prompt ID.",
            result.error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message,
            }))
        );
    }

    return result.data.promptId;
};

// Validate query parameters.
const getValidatedQuery = (schema, query) => {
    const result = schema.safeParse(query);

    if (!result.success) {
        throw new ApiError(
            400,
            "Query validation failed.",
            result.error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message,
            }))
        );
    }

    return result.data;
};

// Validate request body.
const getValidatedBody = (schema, body, message) => {
    const result = schema.safeParse(body);

    if (!result.success) {
        throw new ApiError(
            400,
            message,
            result.error.issues.map((issue) => ({
                field: issue.path.join("."),
                message: issue.message,
            }))
        );
    }

    return result.data;
};

// Get all platform users with search, filters, and pagination.
const getUsers = asyncHandler(async (req, res) => {
    const query = getValidatedQuery(
        listAdminUsersSchema,
        req.query
    );

    const result = await adminService.getUsers(query);

    res.status(200).json(
        new ApiResponse(
            200,
            result,
            "Platform users retrieved successfully."
        )
    );
});

// Get daily platform user registration analytics.
const getUserAnalytics = asyncHandler(async (req, res) => {
    const query = getValidatedQuery(
        adminAnalyticsQuerySchema,
        req.query
    );

    const result = await adminService.getUserAnalytics(query);

    res.status(200).json(
        new ApiResponse(
            200,
            result,
            "User registration analytics retrieved successfully."
        )
    );
});

// Get daily platform prompt creation analytics.
const getPromptAnalytics = asyncHandler(async (req, res) => {
    const query = getValidatedQuery(
        adminAnalyticsQuerySchema,
        req.query
    );

    const result = await adminService.getPromptAnalytics(query);

    res.status(200).json(
        new ApiResponse(
            200,
            result,
            "Prompt analytics retrieved successfully."
        )
    );
});

// Get platform-wide prompt template usage analytics.
const getTemplateAnalytics = asyncHandler(async (req, res) => {
    const result = await adminService.getTemplateAnalytics();

    res.status(200).json(
        new ApiResponse(
            200,
            result,
            "Template analytics retrieved successfully."
        )
    );
});

// Get one user's administrative details.
const getUserById = asyncHandler(async (req, res) => {
    const userId = getValidatedUserId(req.params.userId);

    const user = await adminService.getUserById(userId);

    res.status(200).json(
        new ApiResponse(
            200,
            { user },
            "User details retrieved successfully."
        )
    );
});

// Activate or deactivate a user account.
const updateUserStatus = asyncHandler(async (req, res) => {
    const userId = getValidatedUserId(req.params.userId);

    const body = getValidatedBody(
        updateUserStatusSchema,
        req.body,
        "User status validation failed."
    );

    const user = await adminService.updateUserStatus(
        userId,
        req.user.userId,
        body.isActive
    );

    res.status(200).json(
        new ApiResponse(
            200,
            { user },
            `User account ${body.isActive ? "activated" : "deactivated"} successfully.`
        )
    );
});

// Change a user's role.
const updateUserRole = asyncHandler(async (req, res) => {
    const userId = getValidatedUserId(req.params.userId);

    const body = getValidatedBody(
        updateUserRoleSchema,
        req.body,
        "User role validation failed."
    );

    const user = await adminService.updateUserRole(
        userId,
        req.user.userId,
        body.role
    );

    res.status(200).json(
        new ApiResponse(
            200,
            { user },
            "User role updated successfully."
        )
    );
});

// Get all platform prompts with search, filtering, and pagination.
const getPrompts = asyncHandler(async (req, res) => {
    const query = getValidatedQuery(
        listAdminPromptsSchema,
        req.query
    );

    const result = await adminService.getPrompts(query);

    res.status(200).json(
        new ApiResponse(
            200,
            result,
            "Platform prompts retrieved successfully."
        )
    );
});

// Get one platform prompt with owner information.
const getPromptById = asyncHandler(async (req, res) => {
    const promptId = getValidatedPromptId(req.params.promptId);

    const prompt = await adminService.getPromptById(promptId);

    res.status(200).json(
        new ApiResponse(
            200,
            { prompt },
            "Prompt details retrieved successfully."
        )
    );
});

// Delete a platform prompt and its version history.
const deletePrompt = asyncHandler(async (req, res) => {
    const promptId = getValidatedPromptId(req.params.promptId);

    const prompt = await adminService.deletePrompt(promptId);

    res.status(200).json(
        new ApiResponse(
            200,
            { prompt },
            "Prompt and its version history deleted successfully."
        )
    );
});

const adminController = {
    getOverview: asyncHandler(async (req, res) => {
        const result = await adminService.getOverview();

        res.status(200).json(
            new ApiResponse(
                200,
                result,
                "Platform overview retrieved successfully."
            )
        );
    }),
    getUserAnalytics,
    getPromptAnalytics,
    getTemplateAnalytics,
    getUsers,
    getUserById,
    updateUserStatus,
    updateUserRole,
    getPrompts,
    getPromptById,
    deletePrompt,
};

export default adminController;
