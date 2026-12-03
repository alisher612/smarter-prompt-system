
import "dotenv/config";

import assert from "node:assert/strict";
import mongoose from "mongoose";

import User from "./src/models/User.js";
import adminService from "./src/services/adminService.js";

const testId = Date.now().toString();
const testDatabaseName = `sps_admin_user_analytics_test_${testId}`;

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

// Get a date relative to today.
// Positive offset = past date.
// Negative offset = future date.
const getDateWithOffset = (offset) => {
    const date = getTodayUtc();

    date.setUTCDate(date.getUTCDate() - offset);
    date.setUTCHours(12, 0, 0, 0);

    return date;
};

// Create users and assign controlled registration dates.
const createTestUsers = async () => {
    const fixtures = [
        { name: "Analytics User Today A", offset: 0 },
        { name: "Analytics User Today B", offset: 0 },
        { name: "Analytics User Yesterday", offset: 1 },
        { name: "Analytics User Five Days A", offset: 5 },
        { name: "Analytics User Five Days B", offset: 5 },
        { name: "Analytics User Five Days C", offset: 5 },
        { name: "Analytics User Day Twenty Nine", offset: 29 },
        { name: "Analytics User Day Thirty A", offset: 30 },
        { name: "Analytics User Day Thirty B", offset: 30 },
        { name: "Analytics User Future", offset: -1 },
    ];

    const users = await User.create(
        fixtures.map((fixture, index) => ({
            name: fixture.name,
            email: `analytics-${testId}-${index}@example.com`,
            password: "Password123!",
        }))
    );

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

const runTests = async () => {
    try {
        // Connect to an isolated temporary database.
        const testUri = new URL(process.env.MONGODB_URI);
        testUri.pathname = `/${testDatabaseName}`;

        await mongoose.connect(testUri.toString());

        console.log("Connected to isolated test database.");
        console.log("Starting Admin user analytics tests...\n");

        // Test 1: Empty analytics response.
        await test(
            "Return zero registrations for an empty platform",
            async () => {
                const result = await adminService.getUserAnalytics({
                    days: 30,
                });

                assert.equal(result.periodDays, 30);
                assert.equal(result.totalNewUsers, 0);
                assert.equal(result.data.length, 30);

                assert.ok(
                    result.data.every((item) => item.count === 0)
                );
            }
        );

        // Create users with controlled registration dates.
        await createTestUsers();

        // Test 2: Correct daily registration counts.
        await test(
            "Group registrations correctly by UTC calendar date",
            async () => {
                const result = await adminService.getUserAnalytics({
                    days: 30,
                });

                const today = getTodayUtc()
                    .toISOString()
                    .slice(0, 10);

                const yesterday = getDateWithOffset(1)
                    .toISOString()
                    .slice(0, 10);

                const fiveDaysAgo = getDateWithOffset(5)
                    .toISOString()
                    .slice(0, 10);

                const todayEntry = result.data.find(
                    (item) => item.date === today
                );

                const yesterdayEntry = result.data.find(
                    (item) => item.date === yesterday
                );

                const fiveDaysEntry = result.data.find(
                    (item) => item.date === fiveDaysAgo
                );

                assert.equal(todayEntry.count, 2);
                assert.equal(yesterdayEntry.count, 1);
                assert.equal(fiveDaysEntry.count, 3);
            }
        );

        // Test 3: Fill dates without registrations.
        await test(
            "Include dates with zero registrations",
            async () => {
                const result = await adminService.getUserAnalytics({
                    days: 30,
                });

                const twoDaysAgo = getDateWithOffset(2)
                    .toISOString()
                    .slice(0, 10);

                const entry = result.data.find(
                    (item) => item.date === twoDaysAgo
                );

                assert.ok(entry);
                assert.equal(entry.count, 0);
            }
        );

        // Test 4: Correct total registrations.
        await test(
            "Calculate total registrations within the selected period",
            async () => {
                const result = await adminService.getUserAnalytics({
                    days: 30,
                });

                // 2 today + 1 yesterday + 3 five days ago
                // + 1 twenty-nine days ago = 7.
                assert.equal(result.totalNewUsers, 7);

                assert.equal(
                    result.data.reduce(
                        (total, item) => total + item.count,
                        0
                    ),
                    7
                );
            }
        );

        // Test 5: Seven-day period.
        await test(
            "Return exactly seven dates for a seven-day period",
            async () => {
                const result = await adminService.getUserAnalytics({
                    days: 7,
                });

                assert.equal(result.periodDays, 7);
                assert.equal(result.data.length, 7);
                assert.equal(result.totalNewUsers, 6);
            }
        );

        // Test 6: Ninety-day period.
        await test(
            "Return exactly ninety dates for a ninety-day period",
            async () => {
                const result = await adminService.getUserAnalytics({
                    days: 90,
                });

                assert.equal(result.periodDays, 90);
                assert.equal(result.data.length, 90);
                assert.equal(result.totalNewUsers, 9);
            }
        );

        // Test 7: 365-day period.
        await test(
            "Return exactly 365 dates for a yearly period",
            async () => {
                const result = await adminService.getUserAnalytics({
                    days: 365,
                });

                assert.equal(result.periodDays, 365);
                assert.equal(result.data.length, 365);
                assert.equal(result.totalNewUsers, 9);
            }
        );

        // Test 8: Exclude users outside the selected date range.
        await test(
            "Exclude registrations outside the selected date range",
            async () => {
                const result = await adminService.getUserAnalytics({
                    days: 30,
                });

                const dayThirty = getDateWithOffset(30)
                    .toISOString()
                    .slice(0, 10);

                const futureDate = getDateWithOffset(-1)
                    .toISOString()
                    .slice(0, 10);

                assert.equal(
                    result.data.some(
                        (item) => item.date === dayThirty
                    ),
                    false
                );

                assert.equal(
                    result.data.some(
                        (item) => item.date === futureDate
                    ),
                    false
                );

                assert.equal(result.totalNewUsers, 7);
            }
        );

    } catch (error) {
        console.error("\nAdmin user analytics test setup failed:");
        console.error(error);
        failed++;
    } finally {
        console.log("\nCleaning up isolated test database...");

        if (mongoose.connection.readyState === 1) {
            await mongoose.connection.dropDatabase();
            console.log("Temporary test database dropped.");

            await mongoose.disconnect();
        }

        console.log("\n========== ADMIN USER ANALYTICS TEST SUMMARY ==========");
        console.log(`Passed: ${passed}`);
        console.log(`Failed: ${failed}`);
        console.log(`Total:  ${passed + failed}`);
        console.log("=======================================================");

        if (failed > 0) {
            process.exitCode = 1;
        }
    }
};

runTests();
