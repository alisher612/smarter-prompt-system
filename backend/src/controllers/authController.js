
import authService from "../services/authService.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

import env from "../config/env.js";

const getCookieOptions = () => ({
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: env.NODE_ENV === "production" ? "none" : "lax",
    path: "/",
});

const getCookieSetOptions = () => ({
    ...getCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000,
});

const register = asyncHandler(async (req, res) => {
    const result = await authService.registerUser(req.body);

    res.cookie(
        "accessToken",
        result.accessToken,
        getCookieSetOptions()
    );

    res.status(201).json(
        new ApiResponse(
            201,
            { user: result.user },
            "Account registered successfully."
        )
    );
});

const login = asyncHandler(async (req, res) => {
    const result = await authService.loginUser(req.body);

    res.cookie(
        "accessToken",
        result.accessToken,
        getCookieSetOptions()
    );

    res.status(200).json(
        new ApiResponse(
            200,
            { user: result.user },
            "Login successful."
        )
    );
});

const logout = asyncHandler(async (req, res) => {
    res.clearCookie("accessToken", getCookieOptions());

    res.status(200).json(
        new ApiResponse(
            200,
            null,
            "Logout successful."
        )
    );
});

const getMe = asyncHandler(async (req, res) => {
    const user = await authService.getCurrentUser(req.user.userId);

    res.status(200).json(
        new ApiResponse(
            200,
            { user },
            "Authenticated user retrieved successfully."
        )
    );
});

const updateProfile = asyncHandler(async (req, res) => {
    const user = await authService.updateProfile(
        req.user.userId,
        req.body
    );

    res.status(200).json(
        new ApiResponse(
            200,
            { user },
            "Profile updated successfully."
        )
    );
});

const changePassword = asyncHandler(async (req, res) => {
    const result = await authService.changePassword(
        req.user.userId,
        req.body.currentPassword,
        req.body.newPassword
    );

    res.status(200).json(
        new ApiResponse(
            200,
            null,
            result.message
        )
    );
});

const authController = {
    register,
    login,
    logout,
    getMe,
    updateProfile,
    changePassword,
};

export default authController;
