
import "dotenv/config";

import assert from "node:assert/strict";
import mongoose from "mongoose";

import User from "./src/models/User.js";
import PromptTemplate from "./src/models/PromptTemplate.js";
import adminService from "./src/services/adminService.js";

const testId = Date.now().toString();
const testDatabaseName = `sps_template_analytics_${testId}`;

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

const createTemplate = async ({
    title,
    slug,
    category = "general",
    status = "published",
    usageCount = 0,
}) => {
    return PromptTemplate.create({
        title,
        slug,
        description: `A detailed description for ${title} template.`,
        category,
        promptTemplate: `Create a useful result for ${title}.`,
        variables: [
            {
                name: "topic",
                description: "The main topic",
                required: true,
                defaultValue: "",
            },
        ],
        tags: ["analytics", "testing"],
        status,
        isFeatured: false,
        usageCount,
        createdBy: testUser._id,
    });
};

const runTests = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI, {
            dbName: testDatabaseName,
        });

        console.log("Connected to isolated test database.");
        console.log("Starting Admin template analytics tests...\n");

        testUser = await User.create({
            name: "Template Analytics Test User",
            email: `template-analytics-${testId}@example.com`,
            password: "AnalyticsTestPassword123!",
        });

        // 1. Empty platform.
        await test(
            "Return zero statistics for an empty template collection",
            async () => {
                const result =
                    await adminService.getTemplateAnalytics();

                assert.equal(result.totalTemplates, 0);
                assert.equal(result.publishedTemplates, 0);
                assert.equal(result.draftTemplates, 0);
                assert.equal(result.totalUsage, 0);

                assert.deepEqual(result.categoryBreakdown, []);
                assert.deepEqual(result.mostUsedTemplates, []);
            }
        );

        // 2. Total template count.
        await test(
            "Count all templates correctly",
            async () => {
                await createTemplate({
                    title: "General Template",
                    slug: "general-template",
                    category: "general",
                    status: "published",
                    usageCount: 10,
                });

                await createTemplate({
                    title: "Development Template",
                    slug: "development-template",
                    category: "development",
                    status: "draft",
                    usageCount: 5,
                });

                await createTemplate({
                    title: "Writing Template",
                    slug: "writing-template",
                    category: "writing",
                    status: "published",
                    usageCount: 15,
                });

                const result =
                    await adminService.getTemplateAnalytics();

                assert.equal(result.totalTemplates, 3);
            }
        );

        // 3. Published and draft counts.
        await test(
            "Count published and draft templates correctly",
            async () => {
                const result =
                    await adminService.getTemplateAnalytics();

                assert.equal(result.publishedTemplates, 2);
                assert.equal(result.draftTemplates, 1);

                assert.equal(
                    result.publishedTemplates +
                    result.draftTemplates,
                    result.totalTemplates
                );
            }
        );

        // 4. Total usage.
        await test(
            "Calculate total usage across all templates",
            async () => {
                const result =
                    await adminService.getTemplateAnalytics();

                assert.equal(result.totalUsage, 30);
            }
        );

        // 5. Category template counts.
        await test(
            "Calculate template counts by category",
            async () => {
                await createTemplate({
                    title: "Second Development Template",
                    slug: "second-development-template",
                    category: "development",
                    status: "published",
                    usageCount: 8,
                });

                await createTemplate({
                    title: "Second General Template",
                    slug: "second-general-template",
                    category: "general",
                    status: "draft",
                    usageCount: 3,
                });

                const result =
                    await adminService.getTemplateAnalytics();

                const categoryMap = new Map(
                    result.categoryBreakdown.map((item) => [
                        item.category,
                        item.count,
                    ])
                );

                assert.equal(categoryMap.get("general"), 2);
                assert.equal(categoryMap.get("development"), 2);
                assert.equal(categoryMap.get("writing"), 1);
            }
        );

        // 6. Category usage totals.
        await test(
            "Calculate total usage by category",
            async () => {
                const result =
                    await adminService.getTemplateAnalytics();

                const categoryMap = new Map(
                    result.categoryBreakdown.map((item) => [
                        item.category,
                        item.totalUsage,
                    ])
                );

                assert.equal(categoryMap.get("general"), 13);
                assert.equal(categoryMap.get("development"), 13);
                assert.equal(categoryMap.get("writing"), 15);

                const categoryUsageTotal =
                    result.categoryBreakdown.reduce(
                        (sum, item) => sum + item.totalUsage,
                        0
                    );

                assert.equal(
                    categoryUsageTotal,
                    result.totalUsage
                );
            }
        );

        // 7. Most-used template ordering.
        await test(
            "Return templates ordered by usage count descending",
            async () => {
                const result =
                    await adminService.getTemplateAnalytics();

                const usageCounts =
                    result.mostUsedTemplates.map(
                        (template) => template.usageCount
                    );

                const sortedUsageCounts = [
                    ...usageCounts,
                ].sort((a, b) => b - a);

                assert.deepEqual(
                    usageCounts,
                    sortedUsageCounts
                );
            }
        );

        // 8. Alphabetical ordering for tied usage.
        await test(
            "Sort templates alphabetically when usage counts tie",
            async () => {
                await createTemplate({
                    title: "Alpha Template",
                    slug: "alpha-template",
                    category: "business",
                    status: "published",
                    usageCount: 50,
                });

                await createTemplate({
                    title: "Zulu Template",
                    slug: "zulu-template",
                    category: "business",
                    status: "draft",
                    usageCount: 50,
                });

                const result =
                    await adminService.getTemplateAnalytics();

                const tiedTemplates =
                    result.mostUsedTemplates.filter(
                        (template) => template.usageCount === 50
                    );

                assert.deepEqual(
                    tiedTemplates.map((template) => template.title),
                    ["Alpha Template", "Zulu Template"]
                );
            }
        );

        // 9. Top five limit.
        await test(
            "Return no more than five most-used templates",
            async () => {
                await createTemplate({
                    title: "Extra Template One",
                    slug: "extra-template-one",
                    category: "research",
                    usageCount: 2,
                });

                await createTemplate({
                    title: "Extra Template Two",
                    slug: "extra-template-two",
                    category: "education",
                    usageCount: 1,
                });

                const result =
                    await adminService.getTemplateAnalytics();

                assert.equal(result.mostUsedTemplates.length, 5);
            }
        );

        // 10. Draft templates included.
        await test(
            "Include draft templates in category and usage analytics",
            async () => {
                const result =
                    await adminService.getTemplateAnalytics();

                const businessCategory =
                    result.categoryBreakdown.find(
                        (item) => item.category === "business"
                    );

                assert.ok(businessCategory);
                assert.equal(businessCategory.count, 2);
                assert.equal(businessCategory.totalUsage, 100);

                assert.ok(
                    result.mostUsedTemplates.some(
                        (template) =>
                            template.slug === "zulu-template" &&
                            template.status === "draft"
                    )
                );
            }
        );

        // 11. Zero-usage templates.
        await test(
            "Handle templates with zero usage correctly",
            async () => {
                await createTemplate({
                    title: "Unused Template",
                    slug: "unused-template",
                    category: "productivity",
                    status: "draft",
                    usageCount: 0,
                });

                const result =
                    await adminService.getTemplateAnalytics();

                const productivityCategory =
                    result.categoryBreakdown.find(
                        (item) => item.category === "productivity"
                    );

                assert.ok(productivityCategory);
                assert.equal(productivityCategory.count, 1);
                assert.equal(productivityCategory.totalUsage, 0);

                assert.equal(result.totalUsage, 144);
            }
        );

        // 12. Safe fields only.
        await test(
            "Return only safe fields in most-used template results",
            async () => {
                const result =
                    await adminService.getTemplateAnalytics();

                for (const template of result.mostUsedTemplates) {
                    assert.deepEqual(
                        Object.keys(template).sort(),
                        [
                            "_id",
                            "category",
                            "slug",
                            "status",
                            "title",
                            "usageCount",
                        ].sort()
                    );

                    assert.equal(
                        Object.hasOwn(template, "promptTemplate"),
                        false
                    );

                    assert.equal(
                        Object.hasOwn(template, "variables"),
                        false
                    );

                    assert.equal(
                        Object.hasOwn(template, "createdBy"),
                        false
                    );

                    assert.equal(
                        Object.hasOwn(template, "tags"),
                        false
                    );
                }
            }
        );

        // 13. Category sorting.
        await test(
            "Sort category breakdown by template count descending",
            async () => {
                const result =
                    await adminService.getTemplateAnalytics();

                const counts = result.categoryBreakdown.map(
                    (item) => item.count
                );

                const sortedCounts = [...counts].sort(
                    (a, b) => b - a
                );

                assert.deepEqual(counts, sortedCounts);
            }
        );

        // 14. Category totals.
        await test(
            "Ensure category counts sum to total templates",
            async () => {
                const result =
                    await adminService.getTemplateAnalytics();

                const categoryTotal =
                    result.categoryBreakdown.reduce(
                        (sum, item) => sum + item.count,
                        0
                    );

                assert.equal(
                    categoryTotal,
                    result.totalTemplates
                );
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
