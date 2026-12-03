
import "dotenv/config";

import assert from "node:assert/strict";
import mongoose from "mongoose";

import User from "./src/models/User.js";
import Prompt from "./src/models/Prompt.js";
import PromptVersion from "./src/models/PromptVersion.js";
import Collection from "./src/models/Collection.js";

import { USER_ROLES, PROMPT_VERSION_SOURCES } from "./src/constants/app.constants.js";

import adminService from "./src/services/adminService.js";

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
    let user;
    let collection;
    let prompts = [];
    let deletedPromptId;

    try {
        await mongoose.connect(process.env.MONGODB_URI);

        console.log("Connected to MongoDB.");
        console.log("Starting Admin prompt-management tests...\n");

        // Create a temporary platform user.
        user = await User.create({
            name: `Admin Prompt Owner ${testId}`,
            email: `admin-prompt-owner-${testId}@example.com`,
            password: "Password123!",
            role: USER_ROLES.USER,
            isActive: true,
        });

        // Create a collection for populated collection tests.
        collection = await Collection.create({
            user: user._id,
            name: `Admin Collection ${testId}`,
            description: "Temporary admin prompt test collection",
            color: "#6366f1",
        });

        // Create four platform prompts with different categories.
        prompts = await Prompt.create([
            {
                user: user._id,
                title: `Alpha Prompt ${testId}`,
                description: `Description Alpha ${testId}`,
                category: "development",
                content: `Build a Node.js application ${testId}`,
                currentVersion: 2,
                collectionId: collection._id,
                tags: ["nodejs", "backend"],
            },
            {
                user: user._id,
                title: `Beta Prompt ${testId}`,
                description: `Description Beta ${testId}`,
                category: "writing",
                content: `Write a technical article ${testId}`,
                currentVersion: 1,
            },
            {
                user: user._id,
                title: `Gamma Prompt ${testId}`,
                description: `Description Gamma ${testId}`,
                category: "development",
                content: `Create an Express API ${testId}`,
                currentVersion: 1,
            },
            {
                user: user._id,
                title: `Delta Prompt ${testId}`,
                description: `Description Delta ${testId}`,
                category: "business",
                content: `Prepare a business strategy ${testId}`,
                currentVersion: 1,
            },
        ]);

        const promptIds = prompts.map((prompt) => prompt._id);

        // Create version history for the first prompt.
        await PromptVersion.create([
            {
                prompt: prompts[0]._id,
                user: user._id,
                versionNumber: 1,
                content: "Original prompt content",
                source: PROMPT_VERSION_SOURCES.ORIGINAL,
                changeNote: "Initial version",
            },
            {
                prompt: prompts[0]._id,
                user: user._id,
                versionNumber: 2,
                content: prompts[0].content,
                source: PROMPT_VERSION_SOURCES.EDITED,
                changeNote: "Updated prompt",
            },
        ]);

        // Create version history for the prompt that will be deleted.
        await PromptVersion.create([
            {
                prompt: prompts[3]._id,
                user: user._id,
                versionNumber: 1,
                content: "Original business prompt",
                source: PROMPT_VERSION_SOURCES.ORIGINAL,
            },
            {
                prompt: prompts[3]._id,
                user: user._id,
                versionNumber: 2,
                content: "Updated business prompt",
                source: PROMPT_VERSION_SOURCES.EDITED,
            },
        ]);

        // Test 1: Retrieve platform-wide prompts.
        await test("Retrieve platform-wide prompts", async () => {
            const result = await adminService.getPrompts({
                page: 1,
                limit: 50,
                sort: "newest",
            });

            assert.ok(result.prompts.length >= 4);

            for (const promptId of promptIds) {
                assert.ok(
                    result.prompts.some(
                        (prompt) => prompt._id.toString() === promptId.toString()
                    )
                );
            }

            assert.ok(result.pagination.totalPrompts >= 4);
        });

        // Test 2: Search prompts by title.
        await test("Search prompts by title", async () => {
            const result = await adminService.getPrompts({
                search: `Alpha Prompt ${testId}`,
                page: 1,
                limit: 12,
                sort: "newest",
            });

            assert.equal(result.pagination.totalPrompts, 1);
            assert.equal(result.prompts[0].title, prompts[0].title);
        });

        // Test 3: Search prompts by description.
        await test("Search prompts by description", async () => {
            const result = await adminService.getPrompts({
                search: `Description Beta ${testId}`,
                page: 1,
                limit: 12,
                sort: "newest",
            });

            assert.equal(result.pagination.totalPrompts, 1);
            assert.equal(result.prompts[0].title, prompts[1].title);
        });

        // Test 4: Search prompts by content.
        await test("Search prompts by content", async () => {
            const result = await adminService.getPrompts({
                search: `Express API ${testId}`,
                page: 1,
                limit: 12,
                sort: "newest",
            });

            assert.equal(result.pagination.totalPrompts, 1);
            assert.equal(result.prompts[0].title, prompts[2].title);
        });

        // Test 5: Escape regular expression characters.
        await test("Treat prompt search input as literal text", async () => {
            const result = await adminService.getPrompts({
                search: `Alpha.*Prompt ${testId}`,
                page: 1,
                limit: 12,
                sort: "newest",
            });

            assert.equal(result.pagination.totalPrompts, 0);
        });

        // Test 6: Filter prompts by category.
        await test("Filter prompts by category", async () => {
            const result = await adminService.getPrompts({
                search: `Prompt ${testId}`,
                category: "development",
                page: 1,
                limit: 12,
                sort: "newest",
            });

            assert.equal(result.pagination.totalPrompts, 2);

            assert.ok(
                result.prompts.every(
                    (prompt) => prompt.category === "development"
                )
            );
        });

        // Test 7: Paginate prompt results.
        await test("Paginate platform prompt results correctly", async () => {
            const result = await adminService.getPrompts({
                search: `Prompt ${testId}`,
                page: 1,
                limit: 2,
                sort: "newest",
            });

            assert.equal(result.prompts.length, 2);
            assert.equal(result.pagination.totalPrompts, 4);
            assert.equal(result.pagination.totalPages, 2);
            assert.equal(result.pagination.currentPage, 1);
            assert.equal(result.pagination.hasNextPage, true);
            assert.equal(result.pagination.hasPreviousPage, false);
        });

        // Test 8: Retrieve the second page.
        await test("Retrieve the second page of platform prompts", async () => {
            const result = await adminService.getPrompts({
                search: `Prompt ${testId}`,
                page: 2,
                limit: 2,
                sort: "newest",
            });

            assert.equal(result.prompts.length, 2);
            assert.equal(result.pagination.currentPage, 2);
            assert.equal(result.pagination.hasNextPage, false);
            assert.equal(result.pagination.hasPreviousPage, true);
        });

        // Test 9: Newest-first sorting.
        await test("Sort prompts by newest first", async () => {
            const result = await adminService.getPrompts({
                search: `Prompt ${testId}`,
                page: 1,
                limit: 12,
                sort: "newest",
            });

            const dates = result.prompts.map(
                (prompt) => new Date(prompt.createdAt).getTime()
            );

            assert.deepEqual(
                dates,
                [...dates].sort((a, b) => b - a)
            );
        });

        // Test 10: Oldest-first sorting.
        await test("Sort prompts by oldest first", async () => {
            const result = await adminService.getPrompts({
                search: `Prompt ${testId}`,
                page: 1,
                limit: 12,
                sort: "oldest",
            });

            const dates = result.prompts.map(
                (prompt) => new Date(prompt.createdAt).getTime()
            );

            assert.deepEqual(
                dates,
                [...dates].sort((a, b) => a - b)
            );
        });

        // Test 11: Title ascending sorting.
        await test("Sort prompts by title ascending", async () => {
            const result = await adminService.getPrompts({
                search: `Prompt ${testId}`,
                page: 1,
                limit: 12,
                sort: "title_asc",
            });

            const titles = result.prompts.map((prompt) => prompt.title);

            assert.deepEqual(
                titles,
                [...titles].sort((a, b) => a.localeCompare(b))
            );
        });

        // Test 12: Title descending sorting.
        await test("Sort prompts by title descending", async () => {
            const result = await adminService.getPrompts({
                search: `Prompt ${testId}`,
                page: 1,
                limit: 12,
                sort: "title_desc",
            });

            const titles = result.prompts.map((prompt) => prompt.title);

            assert.deepEqual(
                titles,
                [...titles].sort((a, b) => b.localeCompare(a))
            );
        });

        // Test 13: Owner and collection population.
        await test("Include safe owner and collection information", async () => {
            const result = await adminService.getPrompts({
                search: `Alpha Prompt ${testId}`,
                page: 1,
                limit: 12,
                sort: "newest",
            });

            const prompt = result.prompts[0];

            assert.equal(prompt.user.email, user.email);
            assert.equal(prompt.user.name, user.name);
            assert.equal(prompt.user.role, USER_ROLES.USER);

            assert.equal(
                prompt.collectionId.name,
                collection.name
            );

            assert.equal(
                Object.hasOwn(prompt.user, "password"),
                false
            );
        });

        // Test 14: Retrieve a specific prompt.
        await test("Retrieve a prompt by ID", async () => {
            const prompt = await adminService.getPromptById(prompts[0]._id);

            assert.equal(prompt.title, prompts[0].title);
            assert.equal(prompt.category, "development");
            assert.equal(prompt.user.email, user.email);
        });

        // Test 15: Missing prompt details.
        await test("Return 404 when prompt does not exist", async () => {
            await assert.rejects(
                () => adminService.getPromptById(
                    new mongoose.Types.ObjectId()
                ),
                (error) => error.statusCode === 404
            );
        });

        // Test 16: Delete prompt and all associated versions.
        await test("Delete a prompt and its complete version history", async () => {
            const targetPrompt = prompts[3];

            const result = await adminService.deletePrompt(
                targetPrompt._id
            );

            deletedPromptId = targetPrompt._id;

            assert.equal(
                result.promptId.toString(),
                targetPrompt._id.toString()
            );

            assert.equal(result.title, targetPrompt.title);
            assert.equal(result.deletedVersions, 2);

            const remainingPrompt = await Prompt.findById(
                targetPrompt._id
            );

            const remainingVersions = await PromptVersion.countDocuments({
                prompt: targetPrompt._id,
            });

            assert.equal(remainingPrompt, null);
            assert.equal(remainingVersions, 0);
        });

        // Test 17: Missing prompt deletion.
        await test("Return 404 when deleting a nonexistent prompt", async () => {
            await assert.rejects(
                () => adminService.deletePrompt(
                    new mongoose.Types.ObjectId()
                ),
                (error) => error.statusCode === 404
            );
        });

    } catch (error) {
        console.error("\nAdmin prompt-management test setup failed:");
        console.error(error);
        failed++;
    } finally {
        console.log("\nCleaning up temporary test data...");

        if (prompts.length > 0) {
            const cleanupIds = prompts.map((prompt) => prompt._id);

            await PromptVersion.deleteMany({
                prompt: { $in: cleanupIds },
            });

            await Prompt.deleteMany({
                _id: { $in: cleanupIds },
            });
        }

        if (collection) {
            await Collection.deleteOne({ _id: collection._id });
        }

        if (user) {
            await User.deleteOne({ _id: user._id });
        }

        console.log("Temporary test data cleaned up.");

        await mongoose.disconnect();

        console.log("\n========== ADMIN PROMPT MANAGEMENT TEST SUMMARY ==========");
        console.log(`Passed: ${passed}`);
        console.log(`Failed: ${failed}`);
        console.log(`Total:  ${passed + failed}`);
        console.log("===========================================================");

        if (failed > 0) {
            process.exitCode = 1;
        }
    }
};

runTests();
