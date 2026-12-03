
import mongoose from "mongoose";

import User from "../models/User.js";
import Prompt from "../models/Prompt.js";
import PromptVersion from "../models/PromptVersion.js";
import Collection from "../models/Collection.js";
import PromptTemplate from "../models/PromptTemplate.js";
import AdminOperationLock from "../models/AdminOperationLock.js";

import { USER_ROLES } from "../constants/app.constants.js";

import ApiError from "../utils/ApiError.js";

// Escape special regex characters in user-provided search terms.
const escapeRegex = (value) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Supported user sorting options.
const USER_SORT_OPTIONS = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    name_asc: { name: 1 },
    name_desc: { name: -1 },
};

// Supported platform-wide prompt sorting options.
const PROMPT_SORT_OPTIONS = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    title_asc: { title: 1 },
    title_desc: { title: -1 },
};

// Return safe user information without exposing password fields.
const getSafeUserData = (user) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
});

const adminService = {
    // =========================================================
    // PLATFORM OVERVIEW
    // =========================================================

    // Retrieve overall platform statistics.
    getOverview: async () => {
        const [
            totalUsers,
            activeUsers,
            inactiveUsers,
            totalPrompts,
            totalPromptVersions,
            totalCollections,
            totalTemplates,
            publishedTemplates,
            draftTemplates,
            templateUsage,
        ] = await Promise.all([
            User.countDocuments(),

            User.countDocuments({
                isActive: true,
            }),

            User.countDocuments({
                isActive: false,
            }),

            Prompt.countDocuments(),

            PromptVersion.countDocuments(),

            Collection.countDocuments(),

            PromptTemplate.countDocuments(),

            PromptTemplate.countDocuments({
                status: "published",
            }),

            PromptTemplate.countDocuments({
                status: "draft",
            }),

            PromptTemplate.aggregate([
                {
                    $group: {
                        _id: null,
                        totalUsage: {
                            $sum: "$usageCount",
                        },
                    },
                },
            ]),
        ]);

        return {
            users: {
                total: totalUsers,
                active: activeUsers,
                inactive: inactiveUsers,
            },

            prompts: {
                total: totalPrompts,
                versions: totalPromptVersions,
            },

            collections: {
                total: totalCollections,
            },

            templates: {
                total: totalTemplates,
                published: publishedTemplates,
                drafts: draftTemplates,
                totalUsage: templateUsage[0]?.totalUsage || 0,
            },
        };
    },

    // =========================================================
    // USER REGISTRATION ANALYTICS
    // =========================================================

    // Retrieve daily user registrations for a selected period.
    getUserAnalytics: async ({ days }) => {
        const now = new Date();

        // Use UTC calendar boundaries.
        const endDate = new Date(
            Date.UTC(
                now.getUTCFullYear(),
                now.getUTCMonth(),
                now.getUTCDate() + 1
            )
        );

        const startDate = new Date(endDate);

        startDate.setUTCDate(
            startDate.getUTCDate() - days
        );

        const registrations = await User.aggregate([
            {
                $match: {
                    createdAt: {
                        $gte: startDate,
                        $lt: endDate,
                    },
                },
            },
            {
                $group: {
                    _id: {
                        $dateToString: {
                            format: "%Y-%m-%d",
                            date: "$createdAt",
                            timezone: "UTC",
                        },
                    },
                    count: {
                        $sum: 1,
                    },
                },
            },
            {
                $sort: {
                    _id: 1,
                },
            },
        ]);

        const registrationMap = new Map(
            registrations.map((item) => [
                item._id,
                item.count,
            ])
        );

        const data = [];

        for (
            let date = new Date(startDate);
            date < endDate;
            date.setUTCDate(date.getUTCDate() + 1)
        ) {
            const dateString = date
                .toISOString()
                .slice(0, 10);

            data.push({
                date: dateString,
                count: registrationMap.get(dateString) || 0,
            });
        }

        const totalNewUsers = data.reduce(
            (total, item) => total + item.count,
            0
        );

        return {
            periodDays: days,
            totalNewUsers,
            data,
        };
    },


    // =========================================================
    // PROMPT CREATION ANALYTICS
    // =========================================================

    // Retrieve daily prompt creation trends and category
    // distribution for a selected UTC date range.
    getPromptAnalytics: async ({ days }) => {
        const now = new Date();

        // Use UTC calendar boundaries, consistent with
        // user registration analytics.
        const endDate = new Date(
            Date.UTC(
                now.getUTCFullYear(),
                now.getUTCMonth(),
                now.getUTCDate() + 1
            )
        );

        const startDate = new Date(endDate);

        startDate.setUTCDate(
            startDate.getUTCDate() - days
        );

        const dateFilter = {
            createdAt: {
                $gte: startDate,
                $lt: endDate,
            },
        };

        const [dailyResults, categoryResults, totalNewPrompts] =
            await Promise.all([
                // Group prompts by UTC calendar date.
                Prompt.aggregate([
                    {
                        $match: dateFilter,
                    },
                    {
                        $group: {
                            _id: {
                                $dateToString: {
                                    format: "%Y-%m-%d",
                                    date: "$createdAt",
                                    timezone: "UTC",
                                },
                            },
                            count: {
                                $sum: 1,
                            },
                        },
                    },
                    {
                        $sort: {
                            _id: 1,
                        },
                    },
                ]),

                // Group prompts by category within the
                // same selected date range.
                Prompt.aggregate([
                    {
                        $match: dateFilter,
                    },
                    {
                        $group: {
                            _id: "$category",
                            count: {
                                $sum: 1,
                            },
                        },
                    },
                    {
                        $sort: {
                            count: -1,
                            _id: 1,
                        },
                    },
                ]),

                Prompt.countDocuments(dateFilter),
            ]);

        const dailyMap = new Map(
            dailyResults.map((item) => [
                item._id,
                item.count,
            ])
        );

        const dailyTrends = [];

        // Include dates with zero prompt creations.
        for (
            let date = new Date(startDate);
            date < endDate;
            date.setUTCDate(date.getUTCDate() + 1)
        ) {
            const dateString = date
                .toISOString()
                .slice(0, 10);

            dailyTrends.push({
                date: dateString,
                count: dailyMap.get(dateString) || 0,
            });
        }

        const categoryBreakdown = categoryResults.map(
            (item) => ({
                category: item._id,
                count: item.count,
            })
        );

        return {
            periodDays: days,
            totalNewPrompts,
            dailyTrends,
            categoryBreakdown,
        };
    },

    // =========================================================
    // TEMPLATE USAGE ANALYTICS
    // =========================================================

    // Retrieve all-time platform template statistics.
    getTemplateAnalytics: async () => {
        const [
            totalTemplates,
            publishedTemplates,
            draftTemplates,
            usageResults,
            categoryResults,
            mostUsedTemplates,
        ] = await Promise.all([
            PromptTemplate.countDocuments(),

            PromptTemplate.countDocuments({
                status: "published",
            }),

            PromptTemplate.countDocuments({
                status: "draft",
            }),

            // Calculate aggregate usage across all templates.
            PromptTemplate.aggregate([
                {
                    $group: {
                        _id: null,
                        totalUsage: {
                            $sum: "$usageCount",
                        },
                    },
                },
            ]),

            // Group templates by category.
            PromptTemplate.aggregate([
                {
                    $group: {
                        _id: "$category",
                        count: {
                            $sum: 1,
                        },
                        totalUsage: {
                            $sum: "$usageCount",
                        },
                    },
                },
                {
                    $sort: {
                        count: -1,
                        _id: 1,
                    },
                },
            ]),

            // Return the five most-used templates.
            PromptTemplate.find()
                .select(
                    "title slug category status usageCount"
                )
                .sort({
                    usageCount: -1,
                    title: 1,
                })
                .limit(5)
                .lean(),
        ]);

        return {
            totalTemplates,
            publishedTemplates,
            draftTemplates,
            totalUsage: usageResults[0]?.totalUsage || 0,

            categoryBreakdown: categoryResults.map(
                (item) => ({
                    category: item._id,
                    count: item.count,
                    totalUsage: item.totalUsage,
                })
            ),

            mostUsedTemplates,
        };
    },


    // =========================================================
    // USER MANAGEMENT
    // =========================================================

    // Retrieve platform users with search, filters, sorting,
    // and pagination.
    getUsers: async ({
        search,
        role,
        status,
        page,
        limit,
        sort,
    }) => {
        const filter = {};

        if (search) {
            const searchRegex = new RegExp(
                escapeRegex(search),
                "i"
            );

            filter.$or = [
                { name: searchRegex },
                { email: searchRegex },
            ];
        }

        if (role) {
            filter.role = role;
        }

        if (status === "active") {
            filter.isActive = true;
        }

        if (status === "inactive") {
            filter.isActive = false;
        }

        const skip = (page - 1) * limit;

        const [users, totalUsers] = await Promise.all([
            User.find(filter)
                .select(
                    "_id name email role avatar isActive createdAt updatedAt"
                )
                .sort(USER_SORT_OPTIONS[sort])
                .skip(skip)
                .limit(limit)
                .lean(),

            User.countDocuments(filter),
        ]);

        return {
            users,
            pagination: {
                totalUsers,
                currentPage: page,
                totalPages: Math.ceil(totalUsers / limit),
                hasNextPage: page * limit < totalUsers,
                hasPreviousPage: page > 1,
            },
        };
    },

    // Retrieve one user's administrative details.
    getUserById: async (userId) => {
        const user = await User.findById(userId)
            .select(
                "_id name email role avatar isActive createdAt updatedAt"
            )
            .lean();

        if (!user) {
            throw new ApiError(
                404,
                "User not found."
            );
        }

        return user;
    },

    // Serialize sensitive account updates through a shared
    // lock document and MongoDB transaction.
    executeLockedUserUpdate: async (
        userId,
        adminId,
        update
    ) => {
        // Ensure the shared lock document exists before
        // starting the transaction.
        await AdminOperationLock.updateOne(
            { _id: "global" },
            {
                $setOnInsert: {
                    revision: 0,
                },
            },
            {
                upsert: true,
            }
        );

        const session = await mongoose.startSession();

        let updatedUser;

        try {
            await session.withTransaction(async () => {
                // Every sensitive account update writes to the
                // same document, serializing competing changes.
                await AdminOperationLock.findOneAndUpdate(
                    { _id: "global" },
                    {
                        $inc: {
                            revision: 1,
                        },
                    },
                    {
                        returnDocument: "after",
                        session,
                    }
                );

                const user = await User.findById(userId)
                    .session(session);

                if (!user) {
                    throw new ApiError(
                        404,
                        "User not found."
                    );
                }

                const isSelfUpdate =
                    user._id.toString() === adminId.toString();

                // An administrator cannot deactivate themselves.
                if (
                    isSelfUpdate &&
                    update.isActive === false
                ) {
                    throw new ApiError(
                        403,
                        "You cannot deactivate your own account."
                    );
                }

                // An administrator cannot demote themselves.
                if (
                    isSelfUpdate &&
                    update.role &&
                    update.role !== USER_ROLES.ADMIN
                ) {
                    throw new ApiError(
                        403,
                        "You cannot change your own account's administrator role."
                    );
                }

                // Prevent removal of the last active administrator.
                const removesAdminAccess =
                    user.role === USER_ROLES.ADMIN &&
                    (
                        update.isActive === false ||
                        (
                            update.role &&
                            update.role !== USER_ROLES.ADMIN
                        )
                    );

                if (removesAdminAccess) {
                    const activeAdminCount =
                        await User.countDocuments({
                            role: USER_ROLES.ADMIN,
                            isActive: true,
                        }).session(session);

                    if (activeAdminCount <= 1) {
                        throw new ApiError(
                            400,
                            "The last active administrator cannot be deactivated or demoted."
                        );
                    }
                }

                if (typeof update.isActive === "boolean") {
                    user.isActive = update.isActive;
                }

                if (update.role) {
                    user.role = update.role;
                }

                await user.save({
                    session,
                    validateBeforeSave: true,
                });

                updatedUser = getSafeUserData(user);
            });
        } finally {
            await session.endSession();
        }

        return updatedUser;
    },

    // Activate or deactivate a user account.
    updateUserStatus: async (
        userId,
        adminId,
        isActive
    ) => {
        return adminService.executeLockedUserUpdate(
            userId,
            adminId,
            { isActive }
        );
    },

    // Change a user's platform role.
    updateUserRole: async (
        userId,
        adminId,
        role
    ) => {
        return adminService.executeLockedUserUpdate(
            userId,
            adminId,
            { role }
        );
    },

    // =========================================================
    // PLATFORM-WIDE PROMPT MANAGEMENT
    // =========================================================

    // Retrieve prompts across the entire platform,
    // regardless of their owner.
    getPrompts: async ({
        search,
        category,
        page,
        limit,
        sort,
    }) => {
        const filter = {};

        if (search) {
            const searchRegex = new RegExp(
                escapeRegex(search),
                "i"
            );

            filter.$or = [
                { title: searchRegex },
                { description: searchRegex },
                { content: searchRegex },
            ];
        }

        if (category) {
            filter.category = category;
        }

        const skip = (page - 1) * limit;

        const [prompts, totalPrompts] = await Promise.all([
            Prompt.find(filter)
                .populate({
                    path: "user",
                    select: "name email role",
                })
                .populate({
                    path: "collectionId",
                    select: "name color",
                })
                .sort(PROMPT_SORT_OPTIONS[sort])
                .skip(skip)
                .limit(limit)
                .lean(),

            Prompt.countDocuments(filter),
        ]);

        return {
            prompts,
            pagination: {
                totalPrompts,
                currentPage: page,
                totalPages: Math.ceil(totalPrompts / limit),
                hasNextPage: page * limit < totalPrompts,
                hasPreviousPage: page > 1,
            },
        };
    },

    // Retrieve one platform prompt with its owner and
    // collection information.
    getPromptById: async (promptId) => {
        const prompt = await Prompt.findById(promptId)
            .populate({
                path: "user",
                select: "name email role",
            })
            .populate({
                path: "collectionId",
                select: "name color",
            })
            .lean();

        if (!prompt) {
            throw new ApiError(
                404,
                "Prompt not found."
            );
        }

        return prompt;
    },

    // Permanently delete a platform prompt and its complete
    // version history in one MongoDB transaction.
    deletePrompt: async (promptId) => {
        const session = await mongoose.startSession();

        let deletionResult;

        try {
            await session.withTransaction(async () => {
                const prompt = await Prompt.findById(promptId)
                    .session(session);

                if (!prompt) {
                    throw new ApiError(
                        404,
                        "Prompt not found."
                    );
                }

                // Remove all historical versions belonging
                // to this prompt.
                const versionDeletion =
                    await PromptVersion.deleteMany(
                        {
                            prompt: prompt._id,
                        },
                        {
                            session,
                        }
                    );

                // Remove the prompt itself.
                await Prompt.deleteOne(
                    {
                        _id: prompt._id,
                    },
                    {
                        session,
                    }
                );

                deletionResult = {
                    promptId: prompt._id,
                    title: prompt.title,
                    deletedVersions: versionDeletion.deletedCount,
                };
            });
        } finally {
            await session.endSession();
        }

        return deletionResult;
    },
};

export default adminService;
