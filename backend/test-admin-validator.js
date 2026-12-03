
import assert from "node:assert/strict";

import {
    adminAnalyticsQuerySchema,
    adminPromptIdParamSchema,
    listAdminPromptsSchema,
} from "./src/validators/adminValidator.js";

let passed = 0;
let failed = 0;

const test = (description, callback) => {
    try {
        callback();
        passed++;
        console.log(`PASS: ${description}`);
    } catch (error) {
        failed++;
        console.error(`FAIL: ${description}`);
        console.error(error.message);
    }
};

// Analytics validation tests.
test("Use 30 days as the default analytics period", () => {
    const result = adminAnalyticsQuerySchema.parse({});
    assert.equal(result.days, 30);
});

test("Accept supported analytics periods", () => {
    for (const days of [7, 30, 90, 365]) {
        assert.equal(
            adminAnalyticsQuerySchema.parse({ days }).days,
            days
        );
    }
});

test("Reject unsupported analytics periods", () => {
    assert.equal(
        adminAnalyticsQuerySchema.safeParse({ days: 14 }).success,
        false
    );
});

test("Reject negative analytics periods", () => {
    assert.equal(
        adminAnalyticsQuerySchema.safeParse({ days: -7 }).success,
        false
    );
});

// Platform prompt listing tests.
test("Apply default prompt listing options", () => {
    const result = listAdminPromptsSchema.parse({});

    assert.equal(result.page, 1);
    assert.equal(result.limit, 12);
    assert.equal(result.sort, "newest");
});

test("Accept valid prompt search and category filters", () => {
    const result = listAdminPromptsSchema.parse({
        search: "JavaScript",
        category: "development",
        page: "2",
        limit: "20",
        sort: "oldest",
    });

    assert.equal(result.search, "JavaScript");
    assert.equal(result.category, "development");
    assert.equal(result.page, 2);
    assert.equal(result.limit, 20);
    assert.equal(result.sort, "oldest");
});

test("Reject invalid prompt categories", () => {
    assert.equal(
        listAdminPromptsSchema.safeParse({
            category: "invalid-category",
        }).success,
        false
    );
});

test("Reject prompt page zero", () => {
    assert.equal(
        listAdminPromptsSchema.safeParse({ page: 0 }).success,
        false
    );
});

test("Reject prompt limits above 50", () => {
    assert.equal(
        listAdminPromptsSchema.safeParse({ limit: 100 }).success,
        false
    );
});

test("Reject unsupported prompt sorting options", () => {
    assert.equal(
        listAdminPromptsSchema.safeParse({
            sort: "random",
        }).success,
        false
    );
});

test("Reject unexpected prompt listing fields", () => {
    assert.equal(
        listAdminPromptsSchema.safeParse({
            role: "admin",
        }).success,
        false
    );
});

// Prompt ID validation tests.
test("Accept a valid prompt ObjectId", () => {
    const result = adminPromptIdParamSchema.parse({
        promptId: "507f1f77bcf86cd799439011",
    });

    assert.equal(
        result.promptId,
        "507f1f77bcf86cd799439011"
    );
});

test("Reject an invalid prompt ObjectId", () => {
    assert.equal(
        adminPromptIdParamSchema.safeParse({
            promptId: "invalid-id",
        }).success,
        false
    );
});

console.log("\n========== ADMIN VALIDATOR TEST SUMMARY ==========");
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);
console.log(`Total:  ${passed + failed}`);
console.log("===================================================");

if (failed > 0) {
    process.exitCode = 1;
}
