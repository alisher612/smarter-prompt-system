
import "dotenv/config";

import assert from "node:assert/strict";
import mongoose from "mongoose";

import User from "./src/models/User.js";
import AdminOperationLock from "./src/models/AdminOperationLock.js";
import { USER_ROLES } from "./src/constants/app.constants.js";
import adminService from "./src/services/adminService.js";

const testId = Date.now().toString();
const testDatabaseName = `sps_admin_test_${testId}`;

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
    let adminA;
    let adminB;
    let normalUser;
    let inactiveUser;

    try {
        // Connect to an isolated temporary database.
        const testUri = new URL(process.env.MONGODB_URI);
        testUri.pathname = `/${testDatabaseName}`;

        await mongoose.connect(testUri.toString());

        console.log("Connected to isolated test database.");
        console.log("Starting Admin account-management tests...\n");

        // Create test accounts.
        [adminA, adminB, normalUser, inactiveUser] = await User.create([
            {
                name: "Admin Test A",
                email: `admin-a-${testId}@example.com`,
                password: "Password123!",
                role: USER_ROLES.ADMIN,
                isActive: true,
            },
            {
                name: "Admin Test B",
                email: `admin-b-${testId}@example.com`,
                password: "Password123!",
                role: USER_ROLES.ADMIN,
                isActive: true,
            },
            {
                name: "Normal Test User",
                email: `normal-${testId}@example.com`,
                password: "Password123!",
                role: USER_ROLES.USER,
                isActive: true,
            },
            {
                name: "Inactive Test User",
                email: `inactive-${testId}@example.com`,
                password: "Password123!",
                role: USER_ROLES.USER,
                isActive: false,
            },
        ]);

        const adminId = adminA._id;

        // Test 1: Deactivate a normal user.
        await test("Deactivate a normal user account", async () => {
            const result = await adminService.updateUserStatus(
                normalUser._id,
                adminId,
                false
            );

            assert.equal(result.isActive, false);
            assert.equal(result.role, USER_ROLES.USER);

            const updated = await User.findById(normalUser._id);
            assert.equal(updated.isActive, false);
        });

        // Test 2: Activate an inactive user.
        await test("Activate an inactive user account", async () => {
            const result = await adminService.updateUserStatus(
                inactiveUser._id,
                adminId,
                true
            );

            assert.equal(result.isActive, true);

            const updated = await User.findById(inactiveUser._id);
            assert.equal(updated.isActive, true);
        });

        // Test 3: Promote a normal user.
        await test("Promote a normal user to administrator", async () => {
            const result = await adminService.updateUserRole(
                normalUser._id,
                adminId,
                USER_ROLES.ADMIN
            );

            assert.equal(result.role, USER_ROLES.ADMIN);

            const updated = await User.findById(normalUser._id);
            assert.equal(updated.role, USER_ROLES.ADMIN);
        });

        // Test 4: Demote another administrator.
        await test("Demote another administrator to normal user", async () => {
            const result = await adminService.updateUserRole(
                adminB._id,
                adminId,
                USER_ROLES.USER
            );

            assert.equal(result.role, USER_ROLES.USER);

            const updated = await User.findById(adminB._id);
            assert.equal(updated.role, USER_ROLES.USER);
        });

        // Test 5: Prevent self-deactivation.
        await test("Prevent administrator from deactivating themselves", async () => {
            await assert.rejects(
                () => adminService.updateUserStatus(
                    adminId,
                    adminId,
                    false
                ),
                (error) =>
                    error.statusCode === 403 &&
                    error.message.includes("own account")
            );

            const unchanged = await User.findById(adminId);
            assert.equal(unchanged.isActive, true);
        });

        // Test 6: Prevent self-demotion.
        await test("Prevent administrator from demoting themselves", async () => {
            await assert.rejects(
                () => adminService.updateUserRole(
                    adminId,
                    adminId,
                    USER_ROLES.USER
                ),
                (error) =>
                    error.statusCode === 403 &&
                    error.message.includes("own account")
            );

            const unchanged = await User.findById(adminId);
            assert.equal(unchanged.role, USER_ROLES.ADMIN);
        });

        // Test 7: Prevent removal of the last active administrator.
        await test("Prevent removal of the last active administrator", async () => {
            // Direct service test: simulate a caller who is not the target.
            // HTTP authorization will separately ensure callers are admins.
            await User.updateOne(
                { _id: adminB._id },
                { $set: { role: USER_ROLES.USER } }
            );

            await assert.rejects(
                () => adminService.updateUserStatus(
                    adminId,
                    normalUser._id,
                    false
                ),
                (error) =>
                    error.statusCode === 400 &&
                    error.message.includes("last active administrator")
            );

            const unchanged = await User.findById(adminId);
            assert.equal(unchanged.isActive, true);
        });

        // Test 8: Allow deactivation when another active administrator exists.
        await test("Allow deactivation when another active administrator exists", async () => {
            // Restore admin B for this scenario.
            await User.updateOne(
                { _id: adminB._id },
                { $set: { role: USER_ROLES.ADMIN, isActive: true } }
            );

            const result = await adminService.updateUserStatus(
                adminB._id,
                adminId,
                false
            );

            assert.equal(result.isActive, false);

            const remainingAdmin = await User.findById(adminId);
            assert.equal(remainingAdmin.isActive, true);
        });

        // Test 9: Return 404 for a nonexistent user.
        await test("Return 404 when updating a nonexistent user", async () => {
            const missingUserId = new mongoose.Types.ObjectId();

            await assert.rejects(
                () => adminService.updateUserStatus(
                    missingUserId,
                    adminId,
                    false
                ),
                (error) => error.statusCode === 404
            );
        });

        // Test 10: Never expose password hashes.
        await test("Never expose password hashes in update responses", async () => {
            const result = await adminService.updateUserStatus(
                normalUser._id,
                adminId,
                true
            );

            assert.equal(
                Object.hasOwn(result, "password"),
                false
            );
        });

        // Test 11: Create and update the shared operation lock.
        await test("Use the shared admin operation lock", async () => {
            const lock = await AdminOperationLock.findById("global");

            assert.ok(lock);
            assert.ok(lock.revision >= 1);
        });

    } catch (error) {
        console.error("\nAdmin account-management test setup failed:");
        console.error(error);
        failed++;
    } finally {
        console.log("\nCleaning up isolated test database...");

        if (mongoose.connection.readyState === 1) {
            await mongoose.connection.dropDatabase();
            console.log("Temporary test database dropped.");

            await mongoose.disconnect();
        }

        console.log("\n========== ADMIN ACCOUNT TEST SUMMARY ==========");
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
