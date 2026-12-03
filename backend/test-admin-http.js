
import "dotenv/config";

import assert from "node:assert/strict";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

import app from "./src/app.js";
import env from "./src/config/env.js";

import User from "./src/models/User.js";

const testId = Date.now();

const testUsers = [];

let server;
let baseUrl;

let passed = 0;
let failed = 0;

let adminUser;
let normalUser;

let adminToken;
let userToken;

const analyticsBaselines = {};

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

// Generate a historical registration timestamp.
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

// Capture existing platform analytics before inserting fixtures.
const captureAnalyticsBaselines = async () => {
    for (const days of [7, 30, 90, 365]) {
        const response = await request(
            `/api/v1/admin/analytics/users?days=${days}`,
            {
                token: adminToken,
            }
        );

        assert.equal(
            response.status,
            200,
            `Could not capture ${days}-day analytics baseline`
        );

        assert.equal(response.body.success, true);

        analyticsBaselines[days] = response.body.data;
    }
};

// Create users with controlled registration timestamps.
const createAnalyticsUsers = async () => {
    const fixtures = [
        { name: "Analytics HTTP Today A", offset: 0 },
        { name: "Analytics HTTP Today B", offset: 0 },
        { name: "Analytics HTTP Yesterday", offset: 1 },
        { name: "Analytics HTTP Five Days A", offset: 5 },
        { name: "Analytics HTTP Five Days B", offset: 5 },
        { name: "Analytics HTTP Five Days C", offset: 5 },
        { name: "Analytics HTTP Day Twenty Nine", offset: 29 },
        { name: "Analytics HTTP Day Thirty", offset: 30 },
    ];

    const users = await User.create(
        fixtures.map((fixture, index) => ({
            name: fixture.name,
            email: `analytics-http-${testId}-${index}@example.com`,
            password: "TestPassword123!",
            role: "user",
            isActive: true,
        }))
    );

    testUsers.push(...users.map((user) => user._id));

    await Promise.all(
        users.map((user, index) =>
            User.collection.updateOne(
                { _id: user._id },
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

try {
    await mongoose.connect(env.MONGODB_URI);

    console.log("\nConnected to MongoDB.");
    console.log("Starting Admin HTTP tests...\n");

    // Create temporary administrator and normal user accounts.
    [adminUser, normalUser] = await User.create([
        {
            name: "Admin HTTP Test Administrator",
            email: `admin-http-${testId}@example.com`,
            password: "TestPassword123!",
            role: "admin",
            isActive: true,
        },
        {
            name: "Admin HTTP Test User",
            email: `user-http-${testId}@example.com`,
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

    // 1. Reject unauthenticated admin requests.
    await test("Reject admin requests without authentication", async () => {
        const response = await request("/api/v1/admin/users");

        assert.equal(response.status, 401);
        assert.equal(response.body.success, false);
    });

    // 2. Reject requests from normal users.
    await test("Reject admin access for normal users", async () => {
        const response = await request("/api/v1/admin/users", {
            token: userToken,
        });

        assert.equal(response.status, 403);
        assert.equal(response.body.success, false);
    });

    // 3. Retrieve platform users.
    await test("Allow administrators to retrieve platform users", async () => {
        const response = await request("/api/v1/admin/users", {
            token: adminToken,
        });

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);

        const users = response.body.data.users;

        assert.ok(Array.isArray(users));

        assert.ok(
            users.some(
                (user) => user._id === normalUser._id.toString()
            )
        );
    });

    // 4. Search users by email.
    await test("Search platform users by email", async () => {
        const response = await request(
            `/api/v1/admin/users?search=${encodeURIComponent(normalUser.email)}`,
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 200);

        const users = response.body.data.users;

        assert.ok(
            users.some((user) => user.email === normalUser.email)
        );
    });

    // 5. Retrieve one user.
    await test("Retrieve an individual user's details", async () => {
        const response = await request(
            `/api/v1/admin/users/${normalUser._id}`,
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);

        assert.equal(
            response.body.data.user._id,
            normalUser._id.toString()
        );

        assert.equal(response.body.data.user.role, "user");
    });

    // 6. Reject invalid user IDs.
    await test("Reject invalid user IDs", async () => {
        const response = await request(
            "/api/v1/admin/users/invalid-id",
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 400);
        assert.equal(response.body.success, false);
    });

    // 7. Reject invalid user status.
    await test("Reject invalid account status input", async () => {
        const response = await request(
            `/api/v1/admin/users/${normalUser._id}/status`,
            {
                method: "PATCH",
                token: adminToken,
                body: {
                    isActive: "false",
                },
            }
        );

        assert.equal(response.status, 400);
        assert.equal(response.body.success, false);
    });

    // 8. Prevent administrators from deactivating themselves.
    await test("Prevent administrator self-deactivation", async () => {
        const response = await request(
            `/api/v1/admin/users/${adminUser._id}/status`,
            {
                method: "PATCH",
                token: adminToken,
                body: {
                    isActive: false,
                },
            }
        );

        assert.equal(response.status, 403);
        assert.equal(response.body.success, false);

        const storedAdmin = await User.findById(adminUser._id);

        assert.equal(storedAdmin.isActive, true);
    });

    // 9. Prevent administrators from demoting themselves.
    await test("Prevent administrator self-demotion", async () => {
        const response = await request(
            `/api/v1/admin/users/${adminUser._id}/role`,
            {
                method: "PATCH",
                token: adminToken,
                body: {
                    role: "user",
                },
            }
        );

        assert.equal(response.status, 403);
        assert.equal(response.body.success, false);

        const storedAdmin = await User.findById(adminUser._id);

        assert.equal(storedAdmin.role, "admin");
    });

    // 10. Promote a normal user.
    await test("Allow administrator to promote a normal user", async () => {
        const response = await request(
            `/api/v1/admin/users/${normalUser._id}/role`,
            {
                method: "PATCH",
                token: adminToken,
                body: {
                    role: "admin",
                }
            }
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);
        assert.equal(response.body.data.user.role, "admin");
    });

    // 11. Change another user's role.
    await test("Allow administrator to change another user's role", async () => {
        const response = await request(
            `/api/v1/admin/users/${normalUser._id}/role`,
            {
                method: "PATCH",
                token: adminToken,
                body: {
                    role: "user",
                }
            }
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.data.user.role, "user");
    });

    // 12. Deactivate a normal user.
    await test("Allow administrator to deactivate a user", async () => {
        const response = await request(
            `/api/v1/admin/users/${normalUser._id}/status`,
            {
                method: "PATCH",
                token: adminToken,
                body: {
                    isActive: false,
                }
            }
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);
        assert.equal(response.body.data.user.isActive, false);
    });

    // 13. Ensure deactivated users cannot access protected endpoints.
    await test("Reject authentication for deactivated users", async () => {
        const response = await request("/api/v1/dashboard/overview", {
            token: userToken,
        });

        assert.equal(response.status, 401);
        assert.equal(response.body.success, false);
    });

    // 14. Reactivate the temporary user.
    await test("Allow administrator to reactivate a user", async () => {
        const response = await request(
            `/api/v1/admin/users/${normalUser._id}/status`,
            {
                method: "PATCH",
                token: adminToken,
                body: {
                    isActive: true,
                }
            }
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.data.user.isActive, true);
    });

    // 15. Reject unauthenticated overview requests.
    await test("Reject unauthenticated Admin overview requests", async () => {
        const response = await request("/api/v1/admin/overview");

        assert.equal(response.status, 401);
        assert.equal(response.body.success, false);
    });

    // 16. Reject normal users from overview.
    await test("Reject normal users from Admin overview", async () => {
        const response = await request("/api/v1/admin/overview", {
            token: userToken,
        });

        assert.equal(response.status, 403);
        assert.equal(response.body.success, false);
    });

    // 17. Retrieve platform overview.
    await test("Allow administrators to retrieve platform overview", async () => {
        const response = await request("/api/v1/admin/overview", {
            token: adminToken,
        });

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);

        assert.ok(response.body.data.users);
        assert.ok(response.body.data.prompts);
        assert.ok(response.body.data.collections);
        assert.ok(response.body.data.templates);

        assert.ok(response.body.data.users.total >= 2);
    });

    // 18. Reject unauthenticated user analytics requests.
    await test("Reject unauthenticated user analytics requests", async () => {
        const response = await request(
            "/api/v1/admin/analytics/users"
        );

        assert.equal(response.status, 401);
        assert.equal(response.body.success, false);
    });

    // 19. Reject normal users from analytics.
    await test("Reject normal users from user registration analytics", async () => {
        const response = await request(
            "/api/v1/admin/analytics/users",
            {
                token: userToken,
            }
        );

        assert.equal(response.status, 403);
        assert.equal(response.body.success, false);
    });

    // 20. Capture analytics baselines before adding fixtures.
    await captureAnalyticsBaselines();

    // 21. Create controlled registration fixtures.
    await createAnalyticsUsers();

    // 22. Default analytics period.
    await test("Return user analytics for the default 30-day period", async () => {
        const response = await request(
            "/api/v1/admin/analytics/users",
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);

        const result = response.body.data;
        const baseline = analyticsBaselines[30];

        assert.equal(result.periodDays, 30);
        assert.equal(result.data.length, 30);

        assert.equal(
            result.totalNewUsers,
            baseline.totalNewUsers + 7
        );
    });

    // 23. Verify seven-day analytics.
    await test("Accept a seven-day analytics period", async () => {
        const response = await request(
            "/api/v1/admin/analytics/users?days=7",
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 200);

        const result = response.body.data;
        const baseline = analyticsBaselines[7];

        assert.equal(result.periodDays, 7);
        assert.equal(result.data.length, 7);

        assert.equal(
            result.totalNewUsers,
            baseline.totalNewUsers + 6
        );
    });

    // 24. Verify thirty-day analytics.
    await test("Accept a thirty-day analytics period", async () => {
        const response = await request(
            "/api/v1/admin/analytics/users?days=30",
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 200);

        const result = response.body.data;
        const baseline = analyticsBaselines[30];

        assert.equal(result.periodDays, 30);
        assert.equal(result.data.length, 30);

        assert.equal(
            result.totalNewUsers,
            baseline.totalNewUsers + 7
        );
    });

    // 25. Verify ninety-day analytics.
    await test("Accept a ninety-day analytics period", async () => {
        const response = await request(
            "/api/v1/admin/analytics/users?days=90",
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 200);

        const result = response.body.data;
        const baseline = analyticsBaselines[90];

        assert.equal(result.periodDays, 90);
        assert.equal(result.data.length, 90);

        assert.equal(
            result.totalNewUsers,
            baseline.totalNewUsers + 8
        );
    });

    // 26. Verify yearly analytics.
    await test("Accept a 365-day analytics period", async () => {
        const response = await request(
            "/api/v1/admin/analytics/users?days=365",
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 200);

        const result = response.body.data;
        const baseline = analyticsBaselines[365];

        assert.equal(result.periodDays, 365);
        assert.equal(result.data.length, 365);

        assert.equal(
            result.totalNewUsers,
            baseline.totalNewUsers + 8
        );
    });

    // 27. Reject unsupported periods.
    await test("Reject unsupported analytics periods", async () => {
        for (const days of [15, 400, 0, -7]) {
            const response = await request(
                `/api/v1/admin/analytics/users?days=${days}`,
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
    });

    // 28. Verify daily registration counts against the baseline.
    await test("Return correct daily registration counts", async () => {
        const response = await request(
            "/api/v1/admin/analytics/users?days=30",
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 200);

        const data = response.body.data.data;
        const baselineData = analyticsBaselines[30].data;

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
            getDailyCount(baselineData, fiveDaysAgo) + 3
        );
    });

    // 29. Verify dates without new fixtures retain their baseline counts.
    await test("Include dates with zero additional registrations in HTTP analytics", async () => {
        const response = await request(
            "/api/v1/admin/analytics/users?days=30",
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 200);

        const data = response.body.data.data;
        const baselineData = analyticsBaselines[30].data;

        const twoDaysAgo = getDateWithOffset(2)
            .toISOString()
            .slice(0, 10);

        const entry = data.find(
            (item) => item.date === twoDaysAgo
        );

        assert.ok(entry, "Expected the date to exist in analytics");

        assert.equal(
            entry.count,
            getDailyCount(baselineData, twoDaysAgo)
        );
    });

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

    console.log("\n========== ADMIN HTTP TEST SUMMARY ==========");
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Total:  ${passed + failed}`);
    console.log("=============================================");

    if (failed > 0) {
        process.exitCode = 1;
    }
}
