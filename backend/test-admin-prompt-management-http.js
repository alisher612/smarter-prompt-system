
import "dotenv/config";

import assert from "node:assert/strict";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

import app from "./src/app.js";
import env from "./src/config/env.js";

import User from "./src/models/User.js";
import Prompt from "./src/models/Prompt.js";
import PromptVersion from "./src/models/PromptVersion.js";

import { PROMPT_VERSION_SOURCES } from "./src/constants/app.constants.js";

const testId = Date.now();

const testUsers = [];
const testPrompts = [];

let server;
let baseUrl;

let passed = 0;
let failed = 0;

let adminUser;
let normalUser;
let promptOwner;

let adminToken;
let userToken;

let deletedPromptId;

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

// Create temporary prompt fixtures.
const createPromptFixtures = async () => {
    const prompts = await Prompt.create([
        {
            user: promptOwner._id,
            title: `HTTP Alpha Prompt ${testId}`,
            description: `HTTP Alpha Description ${testId}`,
            category: "development",
            content: `Build a Node.js API ${testId}`,
            currentVersion: 2,
        },
        {
            user: normalUser._id,
            title: `HTTP Beta Prompt ${testId}`,
            description: `HTTP Beta Description ${testId}`,
            category: "writing",
            content: `Write a technical article ${testId}`,
            currentVersion: 1,
        },
        {
            user: promptOwner._id,
            title: `HTTP Gamma Prompt ${testId}`,
            description: `HTTP Gamma Description ${testId}`,
            category: "development",
            content: `Create an Express application ${testId}`,
            currentVersion: 1,
        },
        {
            user: normalUser._id,
            title: `HTTP Delta Prompt ${testId}`,
            description: `HTTP Delta Description ${testId}`,
            category: "business",
            content: `Prepare a business plan ${testId}`,
            currentVersion: 2,
        },
    ]);

    testPrompts.push(...prompts.map((prompt) => prompt._id));

    // Create version history for Alpha.
    await PromptVersion.create([
        {
            prompt: prompts[0]._id,
            user: promptOwner._id,
            versionNumber: 1,
            content: "Original Alpha content",
            source: PROMPT_VERSION_SOURCES.ORIGINAL,
            changeNote: "Initial version",
        },
        {
            prompt: prompts[0]._id,
            user: promptOwner._id,
            versionNumber: 2,
            content: prompts[0].content,
            source: PROMPT_VERSION_SOURCES.EDITED,
            changeNote: "Updated version",
        },
    ]);

    // Create version history for Delta, which will be deleted.
    await PromptVersion.create([
        {
            prompt: prompts[3]._id,
            user: normalUser._id,
            versionNumber: 1,
            content: "Original Delta content",
            source: PROMPT_VERSION_SOURCES.ORIGINAL,
        },
        {
            prompt: prompts[3]._id,
            user: normalUser._id,
            versionNumber: 2,
            content: prompts[3].content,
            source: PROMPT_VERSION_SOURCES.EDITED,
        },
    ]);
};

try {
    await mongoose.connect(env.MONGODB_URI);

    console.log("\nConnected to MongoDB.");
    console.log("Starting Admin prompt-management HTTP tests...\n");

    // Create temporary administrator, normal user, and prompt owner.
    [adminUser, normalUser, promptOwner] = await User.create([
        {
            name: "Admin Prompt HTTP Administrator",
            email: `admin-prompt-http-${testId}@example.com`,
            password: "TestPassword123!",
            role: "admin",
            isActive: true,
        },
        {
            name: "Admin Prompt HTTP User",
            email: `user-prompt-http-${testId}@example.com`,
            password: "TestPassword123!",
            role: "user",
            isActive: true,
        },
        {
            name: "Admin Prompt HTTP Owner",
            email: `owner-prompt-http-${testId}@example.com`,
            password: "TestPassword123!",
            role: "user",
            isActive: true,
        },
    ]);

    testUsers.push(
        adminUser._id,
        normalUser._id,
        promptOwner._id
    );

    adminToken = generateToken(adminUser._id);
    userToken = generateToken(normalUser._id);

    await createPromptFixtures();

    // Start Express on an available local port.
    await new Promise((resolve, reject) => {
        server = app.listen(0, "127.0.0.1", resolve);
        server.once("error", reject);
    });

    baseUrl = `http://127.0.0.1:${server.address().port}`;

    console.log(`Test server running at ${baseUrl}\n`);

    // 1. Reject unauthenticated prompt-list requests.
    await test("Reject unauthenticated platform prompt requests", async () => {
        const response = await request("/api/v1/admin/prompts");

        assert.equal(response.status, 401);
        assert.equal(response.body.success, false);
    });

    // 2. Reject normal users.
    await test("Reject normal users from platform prompt management", async () => {
        const response = await request("/api/v1/admin/prompts", {
            token: userToken,
        });

        assert.equal(response.status, 403);
        assert.equal(response.body.success, false);
    });

    // 3. Retrieve platform-wide prompts.
    await test("Allow administrators to retrieve platform prompts", async () => {
        const response = await request(
            `/api/v1/admin/prompts?search=${encodeURIComponent(`HTTP `)}&limit=50`,
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);

        const prompts = response.body.data.prompts;

        assert.ok(Array.isArray(prompts));

        for (const promptId of testPrompts) {
            assert.ok(
                prompts.some(
                    (prompt) => prompt._id === promptId.toString()
                )
            );
        }

        assert.ok(response.body.data.pagination);
    });

    // 4. Search prompts by title.
    await test("Search platform prompts by title", async () => {
        const response = await request(
            `/api/v1/admin/prompts?search=${encodeURIComponent(`HTTP Alpha Prompt ${testId}`)}`,
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.data.pagination.totalPrompts, 1);
        assert.equal(
            response.body.data.prompts[0].title,
            `HTTP Alpha Prompt ${testId}`
        );
    });

    // 5. Search prompts by description.
    await test("Search platform prompts by description", async () => {
        const response = await request(
            `/api/v1/admin/prompts?search=${encodeURIComponent(`HTTP Beta Description ${testId}`)}`,
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.data.pagination.totalPrompts, 1);
        assert.equal(
            response.body.data.prompts[0].title,
            `HTTP Beta Prompt ${testId}`
        );
    });

    // 6. Search prompts by content.
    await test("Search platform prompts by content", async () => {
        const response = await request(
            `/api/v1/admin/prompts?search=${encodeURIComponent(`Express application ${testId}`)}`,
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.data.pagination.totalPrompts, 1);
        assert.equal(
            response.body.data.prompts[0].title,
            `HTTP Gamma Prompt ${testId}`
        );
    });

    // 7. Filter by category.
    await test("Filter platform prompts by category", async () => {
        const response = await request(
            `/api/v1/admin/prompts?search=${encodeURIComponent(`HTTP `)}&category=development`,
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.data.pagination.totalPrompts, 2);

        assert.ok(
            response.body.data.prompts.every(
                (prompt) => prompt.category === "development"
            )
        );
    });

    // 8. Verify pagination.
    await test("Return correctly paginated platform prompts", async () => {
        const response = await request(
            `/api/v1/admin/prompts?search=${encodeURIComponent(`HTTP `)}&page=1&limit=2`,
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.data.prompts.length, 2);
        assert.equal(response.body.data.pagination.totalPrompts, 4);
        assert.equal(response.body.data.pagination.totalPages, 2);
        assert.equal(response.body.data.pagination.currentPage, 1);
        assert.equal(response.body.data.pagination.hasNextPage, true);
        assert.equal(response.body.data.pagination.hasPreviousPage, false);
    });

    // 9. Reject invalid category.
    await test("Reject unsupported prompt categories", async () => {
        const response = await request(
            "/api/v1/admin/prompts?category=invalid-category",
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 400);
        assert.equal(response.body.success, false);
    });

    // 10. Reject invalid pagination.
    await test("Reject invalid prompt pagination parameters", async () => {
        const response = await request(
            "/api/v1/admin/prompts?page=0&limit=100",
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 400);
        assert.equal(response.body.success, false);
    });

    // 11. Retrieve prompt details.
    await test("Allow administrators to retrieve prompt details", async () => {
        const response = await request(
            `/api/v1/admin/prompts/${testPrompts[0]}`,
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);

        const prompt = response.body.data.prompt;

        assert.equal(prompt._id, testPrompts[0].toString());
        assert.equal(prompt.title, `HTTP Alpha Prompt ${testId}`);
        assert.equal(prompt.user.email, promptOwner.email);
        assert.equal(prompt.user.role, "user");
        assert.equal(Object.hasOwn(prompt.user, "password"), false);
    });

    // 12. Reject unauthenticated prompt-detail requests.
    await test("Reject unauthenticated prompt-detail requests", async () => {
        const response = await request(
            `/api/v1/admin/prompts/${testPrompts[0]}`
        );

        assert.equal(response.status, 401);
        assert.equal(response.body.success, false);
    });

    // 13. Reject normal users from prompt details.
    await test("Reject normal users from prompt details", async () => {
        const response = await request(
            `/api/v1/admin/prompts/${testPrompts[0]}`,
            {
                token: userToken,
            }
        );

        assert.equal(response.status, 403);
        assert.equal(response.body.success, false);
    });

    // 14. Reject invalid prompt IDs.
    await test("Reject invalid prompt IDs", async () => {
        const response = await request(
            "/api/v1/admin/prompts/invalid-id",
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 400);
        assert.equal(response.body.success, false);
    });

    // 15. Return 404 for nonexistent prompt details.
    await test("Return 404 for nonexistent prompt details", async () => {
        const response = await request(
            `/api/v1/admin/prompts/${new mongoose.Types.ObjectId()}`,
            {
                token: adminToken,
            }
        );

        assert.equal(response.status, 404);
        assert.equal(response.body.success, false);
    });

    // 16. Reject normal users from deleting prompts.
    await test("Reject normal users from deleting platform prompts", async () => {
        const response = await request(
            `/api/v1/admin/prompts/${testPrompts[3]}`,
            {
                method: "DELETE",
                token: userToken,
            }
        );

        assert.equal(response.status, 403);
        assert.equal(response.body.success, false);

        const storedPrompt = await Prompt.findById(testPrompts[3]);

        assert.ok(storedPrompt);
    });

    // 17. Reject unauthenticated deletion.
    await test("Reject unauthenticated prompt deletion", async () => {
        const response = await request(
            `/api/v1/admin/prompts/${testPrompts[3]}`,
            {
                method: "DELETE",
            }
        );

        assert.equal(response.status, 401);
        assert.equal(response.body.success, false);
    });

    // 18. Delete prompt and version history.
    await test("Allow administrators to delete a prompt and its version history", async () => {
        const targetPromptId = testPrompts[3];

        const response = await request(
            `/api/v1/admin/prompts/${targetPromptId}`,
            {
                method: "DELETE",
                token: adminToken,
            }
        );

        assert.equal(response.status, 200);
        assert.equal(response.body.success, true);

        assert.equal(
            response.body.data.prompt.promptId.toString(),
            targetPromptId.toString()
        );

        assert.equal(response.body.data.prompt.deletedVersions, 2);

        deletedPromptId = targetPromptId;

        const storedPrompt = await Prompt.findById(targetPromptId);

        const remainingVersions = await PromptVersion.countDocuments({
            prompt: targetPromptId,
        });

        assert.equal(storedPrompt, null);
        assert.equal(remainingVersions, 0);
    });

    // 19. Return 404 when deleting a nonexistent prompt.
    await test("Return 404 when deleting a nonexistent prompt", async () => {
        const response = await request(
            `/api/v1/admin/prompts/${new mongoose.Types.ObjectId()}`,
            {
                method: "DELETE",
                token: adminToken,
            }
        );

        assert.equal(response.status, 404);
        assert.equal(response.body.success, false);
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

        if (testPrompts.length > 0) {
            await PromptVersion.deleteMany({
                prompt: { $in: testPrompts },
            });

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

    console.log("\n========== ADMIN PROMPT MANAGEMENT HTTP SUMMARY ==========");
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Total:  ${passed + failed}`);
    console.log("===========================================================");

    if (failed > 0) {
        process.exitCode = 1;
    }
}
