
import "dotenv/config";

import assert from "node:assert/strict";
import mongoose from "mongoose";

import User from "./src/models/User.js";
import { USER_ROLES } from "./src/constants/app.constants.js";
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
    let users = [];

    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("Connected to MongoDB.");
        console.log("Starting Admin service tests...\n");

        // Create temporary users with different roles and statuses.
        users = await User.create([
            {
                name: `Admin Test Alpha ${testId}`,
                email: `admin-alpha-${testId}@example.com`,
                password: "Password123!",
                role: USER_ROLES.USER,
                isActive: true,
            },
            {
                name: `Admin Test Beta ${testId}`,
                email: `admin-beta-${testId}@example.com`,
                password: "Password123!",
                role: USER_ROLES.ADMIN,
                isActive: true,
            },
            {
                name: `Admin Test Gamma ${testId}`,
                email: `admin-gamma-${testId}@example.com`,
                password: "Password123!",
                role: USER_ROLES.USER,
                isActive: false,
            },
            {
                name: `Admin Test Delta ${testId}`,
                email: `admin-delta-${testId}@example.com`,
                password: "Password123!",
                role: USER_ROLES.USER,
                isActive: true,
            },
        ]);

        const userIds = users.map((user) => user._id);

        // Test 1: Retrieve all users.
        await test("Retrieve all platform users", async () => {
            const result = await adminService.getUsers({
                page: 1,
                limit: 12,
                sort: "newest",
            });

            assert.ok(result.users.length >= 4);
            assert.ok(result.users.some(
                (user) => user.email === users[0].email
            ));
        });

        // Test 2: Search users by name.
        await test("Search users by name", async () => {
            const result = await adminService.getUsers({
                search: `Admin Test Alpha ${testId}`,
                page: 1,
                limit: 12,
                sort: "newest",
            });

            assert.equal(result.pagination.totalUsers, 1);
            assert.equal(result.users[0].email, users[0].email);
        });

        // Test 3: Search users by email.
        await test("Search users by email", async () => {
            const result = await adminService.getUsers({
                search: users[1].email,
                page: 1,
                limit: 12,
                sort: "newest",
            });

            assert.equal(result.pagination.totalUsers, 1);
            assert.equal(result.users[0].email, users[1].email);
        });

        // Test 4: Escape regular expression characters.
        await test("Treat search input as literal text", async () => {
            const result = await adminService.getUsers({
                search: `admin-alpha-${testId}@example.com`,
                page: 1,
                limit: 12,
                sort: "newest",
            });

            assert.equal(result.pagination.totalUsers, 1);
        });

        // Test 5: Filter users by role.
        await test("Filter users by role", async () => {
            const result = await adminService.getUsers({
                role: USER_ROLES.ADMIN,
                search: `admin-beta-${testId}`,
                page: 1,
                limit: 12,
                sort: "newest",
            });

            assert.equal(result.pagination.totalUsers, 1);
            assert.equal(result.users[0].role, USER_ROLES.ADMIN);
        });

        // Test 6: Filter active users.
        await test("Filter active users", async () => {
            const result = await adminService.getUsers({
                search: `admin-`,
                status: "active",
                page: 1,
                limit: 12,
                sort: "newest",
            });

            assert.equal(result.pagination.totalUsers, 3);
            assert.ok(result.users.every((user) => user.isActive === true));
        });

        // Test 7: Filter inactive users.
        await test("Filter inactive users", async () => {
            const result = await adminService.getUsers({
                search: `admin-`,
                status: "inactive",
                page: 1,
                limit: 12,
                sort: "newest",
            });

            assert.equal(result.pagination.totalUsers, 1);
            assert.equal(result.users[0].email, users[2].email);
            assert.equal(result.users[0].isActive, false);
        });

        // Test 8: Pagination.
        await test("Paginate user results correctly", async () => {
            const result = await adminService.getUsers({
                search: `admin-`,
                page: 1,
                limit: 2,
                sort: "newest",
            });

            assert.equal(result.users.length, 2);
            assert.equal(result.pagination.totalUsers, 4);
            assert.equal(result.pagination.totalPages, 2);
            assert.equal(result.pagination.currentPage, 1);
            assert.equal(result.pagination.hasNextPage, true);
            assert.equal(result.pagination.hasPreviousPage, false);
        });

        // Test 9: Second pagination page.
        await test("Retrieve the second page of users", async () => {
            const result = await adminService.getUsers({
                search: `admin-`,
                page: 2,
                limit: 2,
                sort: "newest",
            });

            assert.equal(result.users.length, 2);
            assert.equal(result.pagination.currentPage, 2);
            assert.equal(result.pagination.hasNextPage, false);
            assert.equal(result.pagination.hasPreviousPage, true);
        });

        // Test 10: Oldest-first sorting.
        await test("Sort users by oldest first", async () => {
            const result = await adminService.getUsers({
                search: `admin-`,
                page: 1,
                limit: 12,
                sort: "oldest",
            });

            assert.equal(result.users.length, 4);

            const dates = result.users.map(
                (user) => new Date(user.createdAt).getTime()
            );

            assert.deepEqual(dates, [...dates].sort((a, b) => a - b));
        });

        // Test 11: Safe user data.
        await test("Never expose password hashes in user listings", async () => {
            const result = await adminService.getUsers({
                search: `admin-`,
                page: 1,
                limit: 12,
                sort: "newest",
            });

            assert.ok(result.users.every(
                (user) => !Object.hasOwn(user, "password")
            ));
        });

        // Test 12: Retrieve a specific user.
        await test("Retrieve a user by ID", async () => {
            const user = await adminService.getUserById(users[0]._id);

            assert.equal(user.name, users[0].name);
            assert.equal(user.email, users[0].email);
            assert.equal(user.role, USER_ROLES.USER);
            assert.equal(user.isActive, true);
        });

        // Test 13: Safe individual user details.
        await test("Never expose password hash in user details", async () => {
            const user = await adminService.getUserById(users[0]._id);

            assert.equal(Object.hasOwn(user, "password"), false);
        });

        // Test 14: Missing user.
        await test("Return 404 when user does not exist", async () => {
            await assert.rejects(
                () => adminService.getUserById(
                    new mongoose.Types.ObjectId()
                ),
                (error) => error.statusCode === 404
            );
        });

    } catch (error) {
        console.error("\nAdmin service test setup failed:");
        console.error(error);
        failed++;
    } finally {
        console.log("\nCleaning up temporary test data...");

        if (users.length > 0) {
            await User.deleteMany({
                _id: { $in: users.map((user) => user._id) },
            });
        }

        console.log("Temporary test data cleaned up.");

        await mongoose.disconnect();

        console.log("\n========== ADMIN SERVICE TEST SUMMARY ==========");
        console.log(`Passed: ${passed}`);
        console.log(`Failed: ${failed}`);
        console.log(`Total:  ${passed + failed}`);
        console.log("================================================");

        if (failed > 0) {
            process.exitCode = 1;
        }
    }
};

runTests();
