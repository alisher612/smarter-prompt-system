
import "dotenv/config";

import assert from "node:assert/strict";
import mongoose from "mongoose";

import Prompt from "./src/models/Prompt.js";
import User from "./src/models/User.js";
import adminService from "./src/services/adminService.js";

const testId = Date.now().toString();
const testDatabaseName = `sps_prompt_analytics_${testId}`;

let passed = 0;
let failed = 0;
let testUser;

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

const createPrompt = async ({
    title,
    category = "general",
    createdAt = new Date(),
}) => {
    const prompt = await Prompt.create({
        user: testUser._id,
        title,
        description: `Description for ${title}`,
        category,
        content: `Content for ${title}`,
    });

    await Prompt.collection.updateOne(
        { _id: prompt._id },
        { $set: { createdAt } }
    );

    return prompt;
};

const runTests = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI, {
            dbName: testDatabaseName,
        });

        console.log("Connected to isolated test database.");
        console.log("Starting Admin prompt analytics tests...\n");

        testUser = await User.create({
            name: "Analytics Test User",
            email: `prompt-analytics-${testId}@example.com`,
            password: "AnalyticsTestPassword123!",
        });

        // 1. Empty platform.
        await test(
            "Return zero prompt analytics for an empty platform",
            async () => {
                const result = await adminService.getPromptAnalytics({
                    days: 30,
                });

                assert.equal(result.periodDays, 30);
                assert.equal(result.totalNewPrompts, 0);
                assert.equal(result.dailyTrends.length, 30);

                assert.ok(
                    result.dailyTrends.every(
                        (item) => item.count === 0
                    )
                );

                assert.deepEqual(result.categoryBreakdown, []);
            }
        );

        // 2. Daily grouping and category breakdown.
        await test(
            "Group prompt creations correctly by UTC calendar date",
            async () => {
                const now = new Date();

                const today = new Date(
                    Date.UTC(
                        now.getUTCFullYear(),
                        now.getUTCMonth(),
                        now.getUTCDate(),
                        10
                    )
                );

                const yesterday = new Date(today);
                yesterday.setUTCDate(
                    yesterday.getUTCDate() - 1
                );

                const fiveDaysAgo = new Date(today);
                fiveDaysAgo.setUTCDate(
                    fiveDaysAgo.getUTCDate() - 5
                );

                await createPrompt({
                    title: "Today General",
                    category: "general",
                    createdAt: today,
                });

                await createPrompt({
                    title: "Today Development",
                    category: "development",
                    createdAt: today,
                });

                await createPrompt({
                    title: "Yesterday Development",
                    category: "development",
                    createdAt: yesterday,
                });

                await createPrompt({
                    title: "Five Days Ago Writing",
                    category: "writing",
                    createdAt: fiveDaysAgo,
                });

                const result = await adminService.getPromptAnalytics({
                    days: 30,
                });

                assert.equal(result.totalNewPrompts, 4);

                const trendMap = new Map(
                    result.dailyTrends.map((item) => [
                        item.date,
                        item.count,
                    ])
                );

                assert.equal(
                    trendMap.get(today.toISOString().slice(0, 10)),
                    2
                );

                assert.equal(
                    trendMap.get(yesterday.toISOString().slice(0, 10)),
                    1
                );

                assert.equal(
                    trendMap.get(fiveDaysAgo.toISOString().slice(0, 10)),
                    1
                );

                const categoryMap = new Map(
                    result.categoryBreakdown.map((item) => [
                        item.category,
                        item.count,
                    ])
                );

                assert.equal(categoryMap.get("general"), 1);
                assert.equal(categoryMap.get("development"), 2);
                assert.equal(categoryMap.get("writing"), 1);
                assert.equal(categoryMap.size, 3);
            }
        );

        // 3. Zero-count dates.
        await test(
            "Include zero-count dates between prompt creation dates",
            async () => {
                const result = await adminService.getPromptAnalytics({
                    days: 30,
                });

                assert.equal(result.dailyTrends.length, 30);

                assert.ok(
                    result.dailyTrends.some(
                        (item) => item.count === 0
                    )
                );
            }
        );

        // 4. Exclude prompts outside the selected date range.
        await test(
            "Exclude prompts older than the selected period",
            async () => {
                const now = new Date();

                const endDate = new Date(
                    Date.UTC(
                        now.getUTCFullYear(),
                        now.getUTCMonth(),
                        now.getUTCDate() + 1
                    )
                );

                const outsideDate = new Date(endDate);

                outsideDate.setUTCDate(
                    outsideDate.getUTCDate() - 31
                );

                await createPrompt({
                    title: "Outside Period Prompt",
                    category: "business",
                    createdAt: outsideDate,
                });

                const result = await adminService.getPromptAnalytics({
                    days: 30,
                });

                assert.equal(result.totalNewPrompts, 4);

                assert.ok(
                    !result.categoryBreakdown.some(
                        (item) => item.category === "business"
                    )
                );
            }
        );

        // 5. Exclude future-dated prompts.
        await test(
            "Exclude future-dated prompts",
            async () => {
                const futureDate = new Date();

                futureDate.setUTCDate(
                    futureDate.getUTCDate() + 2
                );

                await createPrompt({
                    title: "Future Prompt",
                    category: "marketing",
                    createdAt: futureDate,
                });

                const result = await adminService.getPromptAnalytics({
                    days: 30,
                });

                assert.equal(result.totalNewPrompts, 4);

                assert.ok(
                    !result.categoryBreakdown.some(
                        (item) => item.category === "marketing"
                    )
                );
            }
        );

        // 6. Seven-day period.
        await test(
            "Return exactly seven daily entries for a seven-day period",
            async () => {
                const result = await adminService.getPromptAnalytics({
                    days: 7,
                });

                assert.equal(result.periodDays, 7);
                assert.equal(result.dailyTrends.length, 7);
                assert.equal(result.totalNewPrompts, 4);
            }
        );

        // 7. Ninety-day period.
        await test(
            "Return exactly ninety daily entries for a ninety-day period",
            async () => {
                const result = await adminService.getPromptAnalytics({
                    days: 90,
                });

                assert.equal(result.periodDays, 90);
                assert.equal(result.dailyTrends.length, 90);
                assert.equal(result.totalNewPrompts, 5);

                assert.ok(
                    result.categoryBreakdown.some(
                        (item) =>
                            item.category === "business" &&
                            item.count === 1
                    )
                );
            }
        );

        // 8. Three hundred sixty-five-day period.
        await test(
            "Return exactly 365 daily entries for a 365-day period",
            async () => {
                const result = await adminService.getPromptAnalytics({
                    days: 365,
                });

                assert.equal(result.periodDays, 365);
                assert.equal(result.dailyTrends.length, 365);
                assert.equal(result.totalNewPrompts, 5);

                assert.ok(
                    result.categoryBreakdown.some(
                        (item) =>
                            item.category === "business" &&
                            item.count === 1
                    )
                );
            }
        );

        // 9. Chronological order.
        await test(
            "Return daily trends in chronological order",
            async () => {
                const result = await adminService.getPromptAnalytics({
                    days: 30,
                });

                const dates = result.dailyTrends.map(
                    (item) => item.date
                );

                const sortedDates = [...dates].sort();

                assert.deepEqual(dates, sortedDates);
            }
        );

        // 10. Exact daily date sequence.
        await test(
            "Return consecutive UTC calendar dates without gaps",
            async () => {
                const result = await adminService.getPromptAnalytics({
                    days: 30,
                });

                for (
                    let index = 1;
                    index < result.dailyTrends.length;
                    index++
                ) {
                    const previous = new Date(
                        `${result.dailyTrends[index - 1].date}T00:00:00.000Z`
                    );

                    previous.setUTCDate(
                        previous.getUTCDate() + 1
                    );

                    assert.equal(
                        result.dailyTrends[index].date,
                        previous.toISOString().slice(0, 10)
                    );
                }
            }
        );

        // 11. Category totals must equal total prompt creations.
        await test(
            "Ensure category counts sum to total new prompts",
            async () => {
                const result = await adminService.getPromptAnalytics({
                    days: 30,
                });

                const categoryTotal =
                    result.categoryBreakdown.reduce(
                        (sum, item) => sum + item.count,
                        0
                    );

                assert.equal(
                    categoryTotal,
                    result.totalNewPrompts
                );
            }
        );

        // 12. Category sorting.
        await test(
            "Sort category breakdown by count descending",
            async () => {
                const result = await adminService.getPromptAnalytics({
                    days: 30,
                });

                const counts = result.categoryBreakdown.map(
                    (item) => item.count
                );

                const sortedCounts = [...counts].sort(
                    (a, b) => b - a
                );

                assert.deepEqual(counts, sortedCounts);
            }
        );

        console.log("\n==================================");
        console.log(`Passed: ${passed}`);
        console.log(`Failed: ${failed}`);
        console.log("==================================\n");
    } catch (error) {
        console.error("Test execution error:", error);
        failed++;
    } finally {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();

        if (failed > 0) {
            process.exitCode = 1;
        }
    }
};

runTests();
