
import "dotenv/config";

import assert from "node:assert/strict";
import mongoose from "mongoose";

import User from "./src/models/User.js";
import Prompt from "./src/models/Prompt.js";
import PromptVersion from "./src/models/PromptVersion.js";
import Collection from "./src/models/Collection.js";

import dashboardService from "./src/services/dashboardService.js";

const testId = Date.now().toString();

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
        console.error(error.message);
    }
};

const runTests = async () => {
    let userA;
    let userB;
    let collectionA;
    let collectionB;
    let promptsA = [];

    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("Connected to MongoDB.");
        console.log("Starting Dashboard service tests...\n");

        // Create two independent users.
        [userA, userB] = await User.create([
            {
                name: "Dashboard User A",
                email: `dashboard-a-${testId}@example.com`,
                password: "Password123!",
            },
            {
                name: "Dashboard User B",
                email: `dashboard-b-${testId}@example.com`,
                password: "Password123!",
            },
        ]);

        const userIdA = userA._id;
        const userIdB = userB._id;

        // Create one collection for each user.
        [collectionA, collectionB] = await Collection.create([
            {
                user: userIdA,
                name: `Dashboard Collection A ${testId}`,
            },
            {
                user: userIdB,
                name: `Dashboard Collection B ${testId}`,
            },
        ]);

        // Create six prompts for user A.
        const categories = [
            "general",
            "general",
            "development",
            "development",
            "writing",
            "writing",
        ];

        for (let i = 0; i < categories.length; i++) {
            const prompt = await Prompt.create({
                user: userIdA,
                title: `Dashboard Prompt ${i + 1} ${testId}`,
                content: `Test prompt content ${i + 1}`,
                category: categories[i],
                isFavorite: i < 2,
                collectionId: collectionA._id,
                currentVersion: 2,
            });

            promptsA.push(prompt);
        }

        // Create one private prompt for user B.
        const promptB = await Prompt.create({
            user: userIdB,
            title: `Private Dashboard Prompt ${testId}`,
            content: "Private user B content",
            category: "business",
        });

        // Create twelve versions for user A.
        const versionsA = [];

        for (const prompt of promptsA) {
            for (let versionNumber = 1; versionNumber <= 2; versionNumber++) {
                versionsA.push({
                    prompt: prompt._id,
                    user: userIdA,
                    versionNumber,
                    content: `Version ${versionNumber} of ${prompt.title}`,
                    source: versionNumber === 1 ? "original" : "edited",
                    changeNote: `Test version ${versionNumber}`,
                });
            }
        }

        await PromptVersion.create(versionsA);

        // Create a private version for user B.
        await PromptVersion.create({
            prompt: promptB._id,
            user: userIdB,
            versionNumber: 1,
            content: "Private version content",
            source: "original",
        });

        // Test 1: Overview statistics.
        await test("Retrieve correct overview statistics", async () => {
            const overview = await dashboardService.getOverview(userIdA);

            assert.equal(overview.totalPrompts, 6);
            assert.equal(overview.favoritePrompts, 2);
            assert.equal(overview.totalCollections, 1);
            assert.equal(overview.totalVersions, 12);
        });

        // Test 2: User isolation in overview.
        await test("Exclude another user's data from overview", async () => {
            const overview = await dashboardService.getOverview(userIdB);

            assert.equal(overview.totalPrompts, 1);
            assert.equal(overview.favoritePrompts, 0);
            assert.equal(overview.totalCollections, 1);
            assert.equal(overview.totalVersions, 1);
        });

        // Test 3: Category distribution.
        await test("Retrieve prompt counts by category", async () => {
            const categories =
                await dashboardService.getCategoryBreakdown(userIdA);

            const categoryMap = new Map(
                categories.map((item) => [item.category, item.count])
            );

            assert.equal(categoryMap.get("general"), 2);
            assert.equal(categoryMap.get("development"), 2);
            assert.equal(categoryMap.get("writing"), 2);
        });

        // Test 4: Include empty categories.
        await test("Include categories with zero prompts", async () => {
            const categories =
                await dashboardService.getCategoryBreakdown(userIdA);

            const categoryMap = new Map(
                categories.map((item) => [item.category, item.count])
            );

            assert.equal(categoryMap.get("marketing"), 0);
            assert.equal(categoryMap.get("education"), 0);
            assert.equal(categories.length, 9);
        });

        // Test 5: Category ownership.
        await test("Exclude another user's prompts from category counts", async () => {
            const categories =
                await dashboardService.getCategoryBreakdown(userIdA);

            const categoryMap = new Map(
                categories.map((item) => [item.category, item.count])
            );

            assert.equal(categoryMap.get("business"), 0);
        });

        // Test 6: Recent prompts.
        await test("Retrieve no more than five recent prompts", async () => {
            const prompts =
                await dashboardService.getRecentPrompts(userIdA);

            assert.equal(prompts.length, 5);
        });

        // Test 7: Recent prompt ownership.
        await test("Return only the authenticated user's prompts", async () => {
            const prompts =
                await dashboardService.getRecentPrompts(userIdA);

            assert.ok(prompts.length > 0);

            assert.ok(
                prompts.every((prompt) =>
                    prompt.title.startsWith("Dashboard Prompt")
                )
            );

            assert.ok(
                prompts.every(
                    (prompt) => !prompt.title.includes("Private Dashboard Prompt")
                )
            );
        });

        // Test 8: Collection population.
        await test("Populate collection details in recent prompts", async () => {
            const prompts =
                await dashboardService.getRecentPrompts(userIdA);

            const promptWithCollection = prompts.find(
                (prompt) => prompt.collectionId
            );

            assert.ok(promptWithCollection);
            assert.equal(
                promptWithCollection.collectionId.name,
                collectionA.name
            );
        });

        // Test 9: Recent activity limit.
        await test("Retrieve no more than ten recent activities", async () => {
            const activities =
                await dashboardService.getRecentActivity(userIdA);

            assert.equal(activities.length, 10);
        });

        // Test 10: Activity ownership.
        await test("Return only the authenticated user's version activity", async () => {
            const activities =
                await dashboardService.getRecentActivity(userIdA);

            assert.ok(
                activities.every(
                    (activity) =>
                        !activity.prompt?.title?.includes("Private Dashboard Prompt")
                )
            );
        });

        // Test 11: Populate prompt details in activity.
        await test("Populate prompt details in recent activity", async () => {
            const activities =
                await dashboardService.getRecentActivity(userIdA);

            assert.ok(activities.length > 0);
            assert.ok(activities.every((activity) => activity.prompt));
            assert.ok(
                activities.every(
                    (activity) => typeof activity.prompt.title === "string"
                )
            );
        });

    } catch (error) {
        console.error("\nDashboard test setup failed:");
        console.error(error);
        failed++;
    } finally {
        console.log("\nCleaning up temporary test data...");

        if (userA && userB) {
            const userIds = [userA._id, userB._id];

            await PromptVersion.deleteMany({
                user: { $in: userIds },
            });

            await Prompt.deleteMany({
                user: { $in: userIds },
            });

            await Collection.deleteMany({
                user: { $in: userIds },
            });

            await User.deleteMany({
                _id: { $in: userIds },
            });
        }

        console.log("Temporary test data cleaned up.");

        await mongoose.disconnect();

        console.log("\n========== DASHBOARD TEST SUMMARY ==========");
        console.log(`Passed: ${passed}`);
        console.log(`Failed: ${failed}`);
        console.log(`Total:  ${passed + failed}`);
        console.log("============================================");

        if (failed > 0) {
            process.exitCode = 1;
        }
    }
};

runTests();
