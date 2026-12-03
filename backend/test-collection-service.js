
import "dotenv/config";

import assert from "node:assert/strict";
import mongoose from "mongoose";

import User from "./src/models/User.js";
import Prompt from "./src/models/Prompt.js";
import Collection from "./src/models/Collection.js";
import PromptVersion from "./src/models/PromptVersion.js";
import collectionService from "./src/services/collectionService.js";
import promptLibraryService from "./src/services/promptLibraryService.js";

const testId = Date.now();

const testUsers = [];
const testCollections = [];
const testPrompts = [];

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
        console.error(`  ${error.message}`);
    }
};

const expectApiError = async (callback, statusCode) => {
    await assert.rejects(callback, (error) => {
        assert.equal(error.statusCode, statusCode);
        return true;
    });
};

try {
    await mongoose.connect(process.env.MONGODB_URI);

    console.log("\nConnected to MongoDB.");
    console.log("Starting Collection service tests...\n");

    // Create two isolated test users.
    const [userA, userB] = await User.create([
        {
            name: "Collection Test User A",
            email: `collection-test-a-${testId}@example.com`,
            password: "TestPassword123!",
        },
        {
            name: "Collection Test User B",
            email: `collection-test-b-${testId}@example.com`,
            password: "TestPassword123!",
        },
    ]);

    testUsers.push(userA._id, userB._id);

    let collectionA;
    let collectionB;
    let collectionC;
    let collectionD;
    let promptA;
    let promptB;

    // 1. Create a collection.
    await test("Create a collection successfully", async () => {
        collectionA = await collectionService.createCollection(
            {
                name: `Development ${testId}`,
                description: "Development resources and prompts.",
                color: "#6366f1",
            },
            userA._id
        );

        testCollections.push(collectionA._id);

        assert.ok(collectionA._id);
        assert.equal(collectionA.name, `Development ${testId}`);
        assert.equal(collectionA.user.toString(), userA._id.toString());
        assert.equal(
            collectionA.description,
            "Development resources and prompts."
        );
        assert.equal(collectionA.color, "#6366f1");
    });

    // 2. Create a collection for another user.
    await test("Create another user's private collection", async () => {
        collectionB = await collectionService.createCollection(
            {
                name: `Private ${testId}`,
            },
            userB._id
        );

        testCollections.push(collectionB._id);

        assert.equal(collectionB.user.toString(), userB._id.toString());
        assert.equal(collectionB.color, "#6366f1");
    });

    // 3. Reject duplicate collection names.
    await test(
        "Reject duplicate collection names for the same user",
        async () => {
            await expectApiError(
                () =>
                    collectionService.createCollection(
                        {
                            name: `Development ${testId}`,
                        },
                        userA._id
                    ),
                409
            );

            const count = await Collection.countDocuments({
                user: userA._id,
                name: `Development ${testId}`,
            });

            assert.equal(count, 1);
        }
    );

    // 4. Allow different users to use the same collection name.
    await test(
        "Allow different users to use the same collection name",
        async () => {
            collectionC = await collectionService.createCollection(
                {
                    name: `Development ${testId}`,
                },
                userB._id
            );

            testCollections.push(collectionC._id);

            assert.equal(collectionC.name, collectionA.name);
            assert.equal(
                collectionC.user.toString(),
                userB._id.toString()
            );
        }
    );

    // Create another collection for user A.
    // This allows us to test duplicate names during updates.
    collectionD = await collectionService.createCollection(
        {
            name: `Personal ${testId}`,
        },
        userA._id
    );

    testCollections.push(collectionD._id);

    // 5. Create prompts assigned to user A's collection.
    await test("Create prompts assigned to an owned collection", async () => {
        const first = await promptLibraryService.createPrompt(
            {
                title: "Collection Test Prompt A",
                content: "Build a secure REST API.",
                collectionId: collectionA._id.toString(),
            },
            userA._id
        );

        const second = await promptLibraryService.createPrompt(
            {
                title: "Collection Test Prompt B",
                content: "Explain database indexing.",
                collectionId: collectionA._id.toString(),
            },
            userA._id
        );

        promptA = first.prompt;
        promptB = second.prompt;

        testPrompts.push(promptA._id, promptB._id);

        assert.equal(
            promptA.collectionId._id.toString(),
            collectionA._id.toString()
        );

        assert.equal(
            promptB.collectionId._id.toString(),
            collectionA._id.toString()
        );
    });

    // 6. List collections with ownership isolation.
    await test(
        "List only collections belonging to the requesting user",
        async () => {
            const result = await collectionService.getCollections({
                userId: userA._id,
            });

            assert.equal(result.collections.length, 2);

            assert.ok(
                result.collections.every(
                    (collection) =>
                        collection.user.toString() === userA._id.toString()
                )
            );
        }
    );

    // 7. Search collections.
    await test("Search collections by name", async () => {
        const result = await collectionService.getCollections({
            userId: userA._id,
            search: "Development",
        });

        assert.equal(result.collections.length, 1);
        assert.equal(
            result.collections[0]._id.toString(),
            collectionA._id.toString()
        );
    });

    // 8. Search safely handles regex-like input.
    await test(
        "Search safely handles regex special characters",
        async () => {
            const result = await collectionService.getCollections({
                userId: userA._id,
                search: "[.*",
            });

            assert.equal(result.collections.length, 0);
        }
    );

    // 9. Search collections by description.
    await test("Search collections by description", async () => {
        const result = await collectionService.getCollections({
            userId: userA._id,
            search: "resources",
        });

        assert.equal(result.collections.length, 1);
        assert.equal(
            result.collections[0]._id.toString(),
            collectionA._id.toString()
        );
    });

    // 10. Sort collections by name.
    await test("Sort collections alphabetically", async () => {
        const result = await collectionService.getCollections({
            userId: userB._id,
            sort: "name_asc",
        });

        assert.equal(result.collections.length, 2);
        assert.ok(
            result.collections[0].name.localeCompare(
                result.collections[1].name
            ) <= 0
        );
    });

    // 11. Verify collection pagination.
    await test(
        "Return correct collection pagination metadata",
        async () => {
            const result = await collectionService.getCollections({
                userId: userB._id,
                page: 1,
                limit: 1,
            });

            assert.equal(result.collections.length, 1);
            assert.equal(result.pagination.total, 2);
            assert.equal(result.pagination.page, 1);
            assert.equal(result.pagination.limit, 1);
            assert.equal(result.pagination.totalPages, 2);
            assert.equal(result.pagination.hasNextPage, true);
            assert.equal(result.pagination.hasPreviousPage, false);
        }
    );

    // 12. Retrieve an owned collection.
    await test("Retrieve an owned collection by ID", async () => {
        const result = await collectionService.getCollectionById(
            collectionA._id.toString(),
            userA._id
        );

        assert.equal(result._id.toString(), collectionA._id.toString());
        assert.equal(result.name, collectionA.name);
    });

    // 13. Reject retrieval of another user's collection.
    await test(
        "Reject retrieval of another user's collection",
        async () => {
            await expectApiError(
                () =>
                    collectionService.getCollectionById(
                        collectionB._id.toString(),
                        userA._id
                    ),
                404
            );
        }
    );

    // 14. Update collection metadata.
    await test(
        "Update collection name, description, and color",
        async () => {
            const result = await collectionService.updateCollection(
                collectionA._id.toString(),
                {
                    name: `Updated Development ${testId}`,
                    description: "Updated collection description.",
                    color: "#16a34a",
                },
                userA._id
            );

            assert.equal(result.name, `Updated Development ${testId}`);
            assert.equal(
                result.description,
                "Updated collection description."
            );
            assert.equal(result.color, "#16a34a");
        }
    );

    // 15. Reject duplicate names during update.
    await test(
        "Reject duplicate collection names during update",
        async () => {
            await expectApiError(
                () =>
                    collectionService.updateCollection(
                        collectionD._id.toString(),
                        {
                            name: `Updated Development ${testId}`,
                        },
                        userA._id
                    ),
                409
            );

            const unchanged = await collectionService.getCollectionById(
                collectionD._id.toString(),
                userA._id
            );

            assert.equal(unchanged.name, `Personal ${testId}`);
        }
    );

    // 16. Reject updates to another user's collection.
    await test(
        "Reject updates to another user's collection",
        async () => {
            await expectApiError(
                () =>
                    collectionService.updateCollection(
                        collectionB._id.toString(),
                        {
                            name: "Unauthorized Update",
                        },
                        userA._id
                    ),
                404
            );
        }
    );

    // 17. Reject deletion of another user's collection.
    await test(
        "Reject deletion of another user's collection",
        async () => {
            await expectApiError(
                () =>
                    collectionService.deleteCollection(
                        collectionB._id.toString(),
                        userA._id
                    ),
                404
            );

            const existing = await Collection.findById(collectionB._id);

            assert.ok(existing);
        }
    );

    // 18. Delete a collection and detach its prompts.
    await test(
        "Delete collection while preserving and detaching its prompts",
        async () => {
            const result = await collectionService.deleteCollection(
                collectionA._id.toString(),
                userA._id
            );

            assert.equal(result.deleted, true);
            assert.equal(
                result.collectionId.toString(),
                collectionA._id.toString()
            );

            const deletedCollection = await Collection.findById(
                collectionA._id
            );

            assert.equal(deletedCollection, null);

            const [updatedPromptA, updatedPromptB] = await Promise.all([
                Prompt.findById(promptA._id).lean(),
                Prompt.findById(promptB._id).lean(),
            ]);

            assert.ok(updatedPromptA);
            assert.ok(updatedPromptB);

            assert.equal(updatedPromptA.collectionId, null);
            assert.equal(updatedPromptB.collectionId, null);

            // Prompt version history must remain intact.
            const versionCount = await PromptVersion.countDocuments({
                prompt: { $in: [promptA._id, promptB._id] },
            });

            assert.equal(versionCount, 2);
        }
    );

    // 19. Reject deletion of a nonexistent collection.
    await test(
        "Reject deletion of a nonexistent collection",
        async () => {
            const nonexistentId = new mongoose.Types.ObjectId();

            await expectApiError(
                () =>
                    collectionService.deleteCollection(
                        nonexistentId.toString(),
                        userA._id
                    ),
                404
            );
        }
    );

} catch (error) {
    console.error("\nTest setup failed:", error);
    process.exitCode = 1;

} finally {
    console.log("\nCleaning up temporary test data...");

    try {
        if (testPrompts.length > 0) {
            await PromptVersion.deleteMany({
                prompt: { $in: testPrompts },
            });

            await Prompt.deleteMany({
                _id: { $in: testPrompts },
            });
        }

        if (testCollections.length > 0) {
            await Collection.deleteMany({
                _id: { $in: testCollections },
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

    console.log("\n========== TEST SUMMARY ==========");
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Total:  ${passed + failed}`);
    console.log("==================================");

    if (failed > 0) {
        process.exitCode = 1;
    }
}
