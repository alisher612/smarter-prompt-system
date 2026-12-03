
import "dotenv/config";

import assert from "node:assert/strict";
import mongoose from "mongoose";

import User from "./src/models/User.js";
import Prompt from "./src/models/Prompt.js";
import PromptVersion from "./src/models/PromptVersion.js";
import Collection from "./src/models/Collection.js";
import PromptTemplate from "./src/models/PromptTemplate.js";

import { USER_ROLES } from "./src/constants/app.constants.js";
import adminService from "./src/services/adminService.js";

const testId = Date.now().toString();
const testDatabaseName = `sps_admin_overview_test_${testId}`;

let passed = 0;
let failed = 0;

const test = async (description, callback) => {
    try {
        await callback();
        passed++;
        console.log(`PASS: ${description}`);
    } catch (error) {
        failed++;
        console.error(`FAIL: ${description}`);
        console.error(error);
    }
};

const runTests = async () => {
    try {
        // Connect to an isolated temporary database.
        const testUri = new URL(process.env.MONGODB_URI);
        testUri.pathname = `/${testDatabaseName}`;

        await mongoose.connect(testUri.toString());

        console.log("Connected to isolated test database.");
        console.log("Starting Admin overview service tests...\n");

        // Test 1: Empty platform statistics.
        await test("Return zero statistics for an empty platform", async () => {
            const result = await adminService.getOverview();

            assert.deepEqual(result, {
                users: {
                    total: 0,
                    active: 0,
                    inactive: 0,
                },
                prompts: {
                    total: 0,
                    versions: 0,
                },
                collections: {
                    total: 0,
                },
                templates: {
                    total: 0,
                    published: 0,
                    drafts: 0,
                    totalUsage: 0,
                },
            });
        });

        // Create test users.
        const [admin, activeUser, inactiveUser] = await User.create([
            {
                name: "Overview Admin",
                email: `overview-admin-${testId}@example.com`,
                password: "Password123!",
                role: USER_ROLES.ADMIN,
                isActive: true,
            },
            {
                name: "Overview Active User",
                email: `overview-active-${testId}@example.com`,
                password: "Password123!",
                role: USER_ROLES.USER,
                isActive: true,
            },
            {
                name: "Overview Inactive User",
                email: `overview-inactive-${testId}@example.com`,
                password: "Password123!",
                role: USER_ROLES.USER,
                isActive: false,
            },
        ]);

        // Create prompts.
        const [promptA, promptB] = await Prompt.create([
            {
                user: activeUser._id,
                title: "Overview Prompt A",
                content: "This is the first overview test prompt.",
                category: "development",
            },
            {
                user: admin._id,
                title: "Overview Prompt B",
                content: "This is the second overview test prompt.",
                category: "writing",
            },
        ]);

        // Create prompt versions.
        await PromptVersion.create([
            {
                prompt: promptA._id,
                user: activeUser._id,
                versionNumber: 1,
                content: "First prompt version.",
                source: "original",
            },
            {
                prompt: promptA._id,
                user: activeUser._id,
                versionNumber: 2,
                content: "Second prompt version.",
                source: "edited",
            },
            {
                prompt: promptB._id,
                user: admin._id,
                versionNumber: 1,
                content: "Another prompt version.",
                source: "original",
            },
        ]);

        // Create collections.
        await Collection.create([
            {
                user: activeUser._id,
                name: "Overview Collection A",
            },
            {
                user: admin._id,
                name: "Overview Collection B",
            },
        ]);

        // Create templates.
        await PromptTemplate.create([
            {
                title: "Overview Published Template",
                slug: `overview-published-${testId}`,
                description: "A published template for overview testing.",
                category: "development",
                promptTemplate: "Create a useful development prompt.",
                status: "published",
                usageCount: 7,
                createdBy: admin._id,
            },
            {
                title: "Overview Draft Template",
                slug: `overview-draft-${testId}`,
                description: "A draft template for overview testing.",
                category: "writing",
                promptTemplate: "Create a useful writing prompt.",
                status: "draft",
                usageCount: 3,
                createdBy: admin._id,
            },
        ]);

        // Test 2: Platform-wide statistics.
        await test("Count platform-wide users, prompts, versions, and collections", async () => {
            const result = await adminService.getOverview();

            assert.deepEqual(result.users, {
                total: 3,
                active: 2,
                inactive: 1,
            });

            assert.deepEqual(result.prompts, {
                total: 2,
                versions: 3,
            });

            assert.deepEqual(result.collections, {
                total: 2,
            });
        });

        // Test 3: Template statistics.
        await test("Count templates by publication status and total usage", async () => {
            const result = await adminService.getOverview();

            assert.deepEqual(result.templates, {
                total: 2,
                published: 1,
                drafts: 1,
                totalUsage: 10,
            });
        });

        // Test 4: Include all user roles in platform totals.
        await test("Include administrators in total user statistics", async () => {
            const result = await adminService.getOverview();

            assert.equal(result.users.total, 3);
        });

    } catch (error) {
        console.error("\nAdmin overview test setup failed:");
        console.error(error);
        failed++;
    } finally {
        console.log("\nCleaning up isolated test database...");

        if (mongoose.connection.readyState === 1) {
            await mongoose.connection.dropDatabase();
            console.log("Temporary test database dropped.");

            await mongoose.disconnect();
        }

        console.log("\n========== ADMIN OVERVIEW TEST SUMMARY ==========");
        console.log(`Passed: ${passed}`);
        console.log(`Failed: ${failed}`);
        console.log(`Total:  ${passed + failed}`);
        console.log("==================================================");

        if (failed > 0) {
            process.exitCode = 1;
        }
    }
};

runTests();
