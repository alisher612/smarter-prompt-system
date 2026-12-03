
import "dotenv/config";

import assert from "node:assert/strict";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

import app from "./src/app.js";
import env from "./src/config/env.js";

import User from "./src/models/User.js";
import Prompt from "./src/models/Prompt.js";
import PromptTemplate from "./src/models/PromptTemplate.js";

const testId = Date.now();

const testUsers = [];
const testPrompts = [];
const testTemplates = [];

let server;
let baseUrl;

let passed = 0;
let failed = 0;

let adminUser;
let normalUser;

let adminToken;
let userToken;

const promptAnalyticsBaselines = {};
let templateAnalyticsBaseline;

// Send an HTTP request to the Express application.
const request = async (
    path,
    {
        method = "GET",
        token,
        body,
    } = {}
) => {
    const headers = {};

    if (body !== undefined) {
        headers["Content-Type"] = "application/json";
    }

    if (token) {
        headers.Cookie = `accessToken=${token}`;
    }

    const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const data = await response.json();

    return {
        status: response.status,
        body: data,
    };
};

// Run an individual test.
const test = async (description, callback) => {
    try {
        await callback();
        passed++;
        console.log(`PASS: ${description}`);
    } catch (error) {
        failed++;
        console.error(`FAIL: ${description}`);
        console.error(`  ${error.message}`);
    }
};

// Generate a JWT compatible with authMiddleware.
const generateToken = (userId) => {
    return jwt.sign(
        {
            userId: userId.toString(),
        },
        env.JWT_SECRET,
        {
            expiresIn: env.JWT_EXPIRES_IN,
            algorithm: "HS256",
        }
    );
};

// Get today's UTC midnight.
const getTodayUtc = () => {
    const now = new Date();

    return new Date(
        Date.UTC(
            now.getUTCFullYear(),
            now.getUTCMonth(),
            now.getUTCDate()
        )
    );
};

// Generate a historical timestamp.
const getDateWithOffset = (offset) => {
    const date = getTodayUtc();

    date.setUTCDate(date.getUTCDate() - offset);
    date.setUTCHours(12, 0, 0, 0);

    return date;
};

// Get a daily count for a particular date.
const getDailyCount = (analyticsData, date) => {
    return (
        analyticsData.find((item) => item.date === date)?.count ?? 0
    );
};

// Get a category entry.
const getCategoryEntry = (analyticsData, category) => {
    return analyticsData.find(
        (item) => item.category === category
    );
};

// Capture prompt analytics before inserting fixtures.
const capturePromptAnalyticsBaselines = async () => {
    for (const days of [7, 30, 90, 365]) {
        const response = await request(
            `/api/v1/admin/analytics/prompts?days=${days}`,
            {
                token: adminToken,
            }
        );

        assert.equal(
            response.status,
            200,
            `Could not capture ${days}-day prompt analytics baseline`
        );

        assert.equal(response.body.success, true);

        promptAnalyticsBaselines[days] = response.body.data;
    }
};

// Capture template analytics before inserting fixtures.
const captureTemplateAnalyticsBaseline = async () => {
    const response = await request(
        "/api/v1/admin/analytics/templates",
        {
            token: adminToken,
        }
    );

    assert.equal(
        response.status,
        200,
        "Could not capture template analytics baseline"
    );

    assert.equal(response.body.success, true);

    templateAnalyticsBaseline = response.body.data;
};

// Create prompts with controlled creation dates.
const createPromptAnalyticsFixtures = async () => {
    const fixtures = [
        {
            title: `Analytics HTTP Prompt Today A ${testId}`,
            category: "general",
            offset: 0,
        },
        {
            title: `Analytics HTTP Prompt Today B ${testId}`,
            category: "development",
            offset: 0,
        },
        {
            title: `Analytics HTTP Prompt Yesterday ${testId}`,
            category: "writing",
            offset: 1,
        },
        {
            title: `Analytics HTTP Prompt Five Days ${testId}`,
            category: "general",
            offset: 5,
        },
    ];

    const prompts = await Prompt.create(
        fixtures.map((fixture) => ({
            user: adminUser._id,
            title: fixture.title,
            description: "Temporary prompt analytics HTTP test fixture.",
            category: fixture.category,
            content: "Generate a useful response for this test fixture.",
            currentVersion: 1,
            isFavorite: false,
            tags: [],
        }))
    );

    testPrompts.push(...prompts.map((prompt) => prompt._id));

    await Promise.all(
        prompts.map((prompt, index) =>
            Prompt.collection.updateOne(
                { _id: prompt._id },
                {
                    $set: {
                        createdAt: getDateWithOffset(
                            fixtures[index].offset
                        ),
                    },
                }
            )
        )
    );
};

// Create template analytics fixtures.
const createTemplateAnalyticsFixtures = async () => {
    const fixtures = [
        {
            title: `Analytics HTTP General Template ${testId}`,
            slug: `analytics-http-general-${testId}`,
            category: "general",
            status: "published",
            usageCount: 10000,
        },
        {
            title: `Analytics HTTP Development Template ${testId}`,
            slug: `analytics-http-development-${testId}`,
            category: "development",
            status: "published",
            usageCount: 9000,
        },
        {
            title: `Analytics HTTP Draft Template ${testId}`,
            slug: `analytics-http-draft-${testId}`,
            category: "general",
            status: "draft",
            usageCount: 0,
        },
    ];

    const templates = await PromptTemplate.create(
        fixtures.map((fixture) => ({
            title: fixture.title,
            slug: fixture.slug,
            description: "Temporary template analytics HTTP test fixture.",
            category: fixture.category,
            promptTemplate:
                "Create a useful response for {{topic}}.",
            variables: [
                {
                    name: "topic",
                    description: "The subject of the response.",
                    required: true,
                },
            ],
            tags: ["analytics"],
            status: fixture.status,
            isFeatured: false,
            usageCount: fixture.usageCount,
            createdBy: adminUser._id,
        }))
    );

    testTemplates.push(
        ...templates.map((template) => template._id)
    );
};

try {
    await mongoose.connect(env.MONGODB_URI);

    console.log("\nConnected to MongoDB.");
    console.log("Starting Admin analytics HTTP tests...\n");

    // Create temporary administrator and normal user accounts.
    [adminUser, normalUser] = await User.create([
        {
            name: "Analytics HTTP Test Administrator",
            email: `analytics-admin-${testId}@example.com`,
            password: "TestPassword123!",
            role: "admin",
            isActive: true,
        },
        {
            name: "Analytics HTTP Test User",
            email: `analytics-user-${testId}@example.com`,
            password: "TestPassword123!",
            role: "user",
            isActive: true,
        },
    ]);

    testUsers.push(adminUser._id, normalUser._id);

    adminToken = generateToken(adminUser._id);
    userToken = generateToken(normalUser._id);

    // Start Express on an available local port.
    await new Promise((resolve, reject) => {
        server = app.listen(0, "127.0.0.1", resolve);
        server.once("error", reject);
    });

    baseUrl = `http://127.0.0.1:${server.address().port}`;

    console.log(`Test server running at ${baseUrl}\n`);

    // 1. Prompt analytics authentication.
    await test(
        "Reject unauthenticated prompt analytics requests",
        async () => {
            const response = await request(
                "/api/v1/admin/analytics/prompts"
            );

            assert.equal(response.status, 401);
            assert.equal(response.body.success, false);
        }
    );

    // 2. Prompt analytics authorization.
    await test(
        "Reject normal users from prompt analytics",
        async () => {
            const response = await request(
                "/api/v1/admin/analytics/prompts",
                {
                    token: userToken,
                }
            );

            assert.equal(response.status, 403);
            assert.equal(response.body.success, false);
        }
    );

    // 3. Template analytics authentication.
    await test(
        "Reject unauthenticated template analytics requests",
        async () => {
            const response = await request(
                "/api/v1/admin/analytics/templates"
            );

            assert.equal(response.status, 401);
            assert.equal(response.body.success, false);
        }
    );

    // 4. Template analytics authorization.
    await test(
        "Reject normal users from template analytics",
        async () => {
            const response = await request(
                "/api/v1/admin/analytics/templates",
                {
                    token: userToken,
                }
            );

            assert.equal(response.status, 403);
            assert.equal(response.body.success, false);
        }
    );

    // 5. Capture analytics baselines before adding fixtures.
    await capturePromptAnalyticsBaselines();
    await captureTemplateAnalyticsBaseline();

    // 6. Create controlled prompt and template fixtures.
    await createPromptAnalyticsFixtures();
    await createTemplateAnalyticsFixtures();

    // 7. Default prompt analytics period.
    await test(
        "Return prompt analytics for the default 30-day period",
        async () => {
            const response = await request(
                "/api/v1/admin/analytics/prompts",
                {
                    token: adminToken,
                }
            );

            assert.equal(response.status, 200);
            assert.equal(response.body.success, true);

            const result = response.body.data;
            const baseline = promptAnalyticsBaselines[30];

            assert.equal(result.periodDays, 30);
            assert.equal(result.dailyTrends.length, 30);

            assert.equal(
                result.totalNewPrompts,
                baseline.totalNewPrompts + 4
            );
        }
    );

    // 8. Seven-day prompt analytics.
    await test(
        "Accept a seven-day prompt analytics period",
        async () => {
            const response = await request(
                "/api/v1/admin/analytics/prompts?days=7",
                {
                    token: adminToken,
                }
            );

            assert.equal(response.status, 200);
            assert.equal(response.body.success, true);

            const result = response.body.data;
            const baseline = promptAnalyticsBaselines[7];

            assert.equal(result.periodDays, 7);
            assert.equal(result.dailyTrends.length, 7);

            assert.equal(
                result.totalNewPrompts,
                baseline.totalNewPrompts + 4
            );
        }
    );

    // 9. Thirty-day prompt analytics.
    await test(
        "Accept a thirty-day prompt analytics period",
        async () => {
            const response = await request(
                "/api/v1/admin/analytics/prompts?days=30",
                {
                    token: adminToken,
                }
            );

            assert.equal(response.status, 200);

            const result = response.body.data;
            const baseline = promptAnalyticsBaselines[30];

            assert.equal(result.periodDays, 30);
            assert.equal(result.dailyTrends.length, 30);

            assert.equal(
                result.totalNewPrompts,
                baseline.totalNewPrompts + 4
            );
        }
    );

    // 10. Ninety-day prompt analytics.
    await test(
        "Accept a ninety-day prompt analytics period",
        async () => {
            const response = await request(
                "/api/v1/admin/analytics/prompts?days=90",
                {
                    token: adminToken,
                }
            );

            assert.equal(response.status, 200);

            const result = response.body.data;
            const baseline = promptAnalyticsBaselines[90];

            assert.equal(result.periodDays, 90);
            assert.equal(result.dailyTrends.length, 90);

            assert.equal(
                result.totalNewPrompts,
                baseline.totalNewPrompts + 4
            );
        }
    );

    // 11. 365-day prompt analytics.
    await test(
        "Accept a 365-day prompt analytics period",
        async () => {
            const response = await request(
                "/api/v1/admin/analytics/prompts?days=365",
                {
                    token: adminToken,
                }
            );

            assert.equal(response.status, 200);

            const result = response.body.data;
            const baseline = promptAnalyticsBaselines[365];

            assert.equal(result.periodDays, 365);
            assert.equal(result.dailyTrends.length, 365);

            assert.equal(
                result.totalNewPrompts,
                baseline.totalNewPrompts + 4
            );
        }
    );

    // 12. Reject unsupported prompt analytics periods.
    await test(
        "Reject unsupported prompt analytics periods",
        async () => {
            for (const days of [15, 400, 0, -7]) {
                const response = await request(
                    `/api/v1/admin/analytics/prompts?days=${days}`,
                    {
                        token: adminToken,
                    }
                );

                assert.equal(
                    response.status,
                    400,
                    `Expected period ${days} to be rejected`
                );

                assert.equal(response.body.success, false);
            }
        }
    );

    // 13. Verify daily prompt creation counts.
    await test(
        "Return correct daily prompt creation counts",
        async () => {
            const response = await request(
                "/api/v1/admin/analytics/prompts?days=30",
                {
                    token: adminToken,
                }
            );

            assert.equal(response.status, 200);

            const data = response.body.data.dailyTrends;
            const baselineData =
                promptAnalyticsBaselines[30].dailyTrends;

            const today = getTodayUtc()
                .toISOString()
                .slice(0, 10);

            const yesterday = getDateWithOffset(1)
                .toISOString()
                .slice(0, 10);

            const fiveDaysAgo = getDateWithOffset(5)
                .toISOString()
                .slice(0, 10);

            assert.equal(
                getDailyCount(data, today),
                getDailyCount(baselineData, today) + 2
            );

            assert.equal(
                getDailyCount(data, yesterday),
                getDailyCount(baselineData, yesterday) + 1
            );

            assert.equal(
                getDailyCount(data, fiveDaysAgo),
                getDailyCount(baselineData, fiveDaysAgo) + 1
            );
        }
    );

    // 14. Verify prompt category counts.
    await test(
        "Return correct prompt category breakdown",
        async () => {
            const response = await request(
                "/api/v1/admin/analytics/prompts?days=30",
                {
                    token: adminToken,
                }
            );

            assert.equal(response.status, 200);

            const result = response.body.data;
            const baselineCategories =
                promptAnalyticsBaselines[30].categoryBreakdown;

            const expectedIncrements = {
                general: 2,
                development: 1,
                writing: 1,
            };

            for (const [category, increment] of Object.entries(
                expectedIncrements
            )) {
                const actual = getCategoryEntry(
                    result.categoryBreakdown,
                    category
                );

                const baseline = getCategoryEntry(
                    baselineCategories,
                    category
                );

                assert.equal(
                    actual?.count ?? 0,
                    (baseline?.count ?? 0) + increment,
                    `Unexpected count for ${category}`
                );
            }
        }
    );

    // 15. Template analytics access and statistics.
    await test(
        "Allow administrators to retrieve template analytics",
        async () => {
            const response = await request(
                "/api/v1/admin/analytics/templates",
                {
                    token: adminToken,
                }
            );

            assert.equal(response.status, 200);
            assert.equal(response.body.success, true);

            const result = response.body.data;

            assert.equal(
                result.totalTemplates,
                templateAnalyticsBaseline.totalTemplates + 3
            );

            assert.equal(
                result.publishedTemplates,
                templateAnalyticsBaseline.publishedTemplates + 2
            );

            assert.equal(
                result.draftTemplates,
                templateAnalyticsBaseline.draftTemplates + 1
            );

            assert.equal(
                result.totalUsage,
                templateAnalyticsBaseline.totalUsage + 19000
            );
        }
    );

    // 16. Verify template category statistics.
    await test(
        "Return correct template category breakdown",
        async () => {
            const response = await request(
                "/api/v1/admin/analytics/templates",
                {
                    token: adminToken,
                }
            );

            assert.equal(response.status, 200);

            const categories = response.body.data.categoryBreakdown;
            const baselineCategories =
                templateAnalyticsBaseline.categoryBreakdown;

            const expectedIncrements = {
                general: {
                    count: 2,
                    totalUsage: 10000,
                },
                development: {
                    count: 1,
                    totalUsage: 9000,
                },
            };

            for (const [category, expected] of Object.entries(
                expectedIncrements
            )) {
                const actual = getCategoryEntry(
                    categories,
                    category
                );

                const baseline = getCategoryEntry(
                    baselineCategories,
                    category
                );

                assert.equal(
                    actual?.count ?? 0,
                    (baseline?.count ?? 0) + expected.count,
                    `Unexpected template count for ${category}`
                );

                assert.equal(
                    actual?.totalUsage ?? 0,
                    (baseline?.totalUsage ?? 0) + expected.totalUsage,
                    `Unexpected template usage for ${category}`
                );
            }
        }
    );

    // 17. Verify most-used templates.
    await test(
        "Include the highest-usage templates in most-used results",
        async () => {
            const response = await request(
                "/api/v1/admin/analytics/templates",
                {
                    token: adminToken,
                }
            );

            assert.equal(response.status, 200);

            const mostUsed =
                response.body.data.mostUsedTemplates;

            assert.ok(Array.isArray(mostUsed));
            assert.ok(mostUsed.length <= 5);

            const fixtureSlugs = [
                `analytics-http-general-${testId}`,
                `analytics-http-development-${testId}`,
            ];

            for (const slug of fixtureSlugs) {
                assert.ok(
                    mostUsed.some((template) => template.slug === slug),
                    `Expected ${slug} in most-used templates`
                );
            }

            assert.ok(
                mostUsed[0].usageCount >= mostUsed[1].usageCount
            );
        }
    );

} catch (error) {
    console.error("\nTest setup failed:", error);
    process.exitCode = 1;

} finally {
    console.log("\nCleaning up temporary test data...");

    try {
        if (server) {
            await new Promise((resolve, reject) => {
                server.close((error) => {
                    if (error) reject(error);
                    else resolve();
                });
            });
        }

        if (testTemplates.length > 0) {
            await PromptTemplate.deleteMany({
                _id: { $in: testTemplates },
            });
        }

        if (testPrompts.length > 0) {
            await Prompt.deleteMany({
                _id: { $in: testPrompts },
            });
        }

        if (testUsers.length > 0) {
            await User.deleteMany({
                _id: { $in: testUsers },
            });
        }

        console.log("Temporary test data cleaned up.");

    } catch (cleanupError) {
        console.error("Cleanup failed:", cleanupError.message);
        process.exitCode = 1;
    }

    await mongoose.disconnect();

    console.log("\n========== ADMIN ANALYTICS HTTP SUMMARY ==========");
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Total:  ${passed + failed}`);
    console.log("==================================================");

    if (failed > 0) {
        process.exitCode = 1;
    }
}
