
import "dotenv/config";

import assert from "node:assert/strict";
import mongoose from "mongoose";

import User from "./src/models/User.js";
import Prompt from "./src/models/Prompt.js";
import PromptVersion from "./src/models/PromptVersion.js";
import Collection from "./src/models/Collection.js";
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
  console.log("Starting Prompt Library service tests...\n");

  // Create two isolated test users.
  const [userA, userB] = await User.create([
    {
      name: "Prompt Test User A",
      email: `prompt-test-a-${testId}@example.com`,
      password: "TestPassword123!",
    },
    {
      name: "Prompt Test User B",
      email: `prompt-test-b-${testId}@example.com`,
      password: "TestPassword123!",
    },
  ]);

  testUsers.push(userA._id, userB._id);

  // Create one collection for each user.
  const [collectionA, collectionB] = await Collection.create([
    {
      user: userA._id,
      name: `Development ${testId}`,
    },
    {
      user: userB._id,
      name: `Private ${testId}`,
    },
  ]);

  testCollections.push(collectionA._id, collectionB._id);

  let promptA;
  let promptB;
  let promptC;

  // 1. Create a prompt.
  await test("Create a saved prompt successfully", async () => {
    const result = await promptLibraryService.createPrompt(
      {
        title: "Node.js API Development",
        description: "A prompt for designing REST APIs.",
        category: "development",
        content: "Design a secure REST API using Node.js and Express.",
        collectionId: collectionA._id.toString(),
        tags: ["nodejs", "express"],
        source: "original",
        changeNote: "Initial prompt.",
      },
      userA._id
    );

    promptA = result.prompt;
    testPrompts.push(promptA._id);

    assert.ok(promptA._id);
    assert.equal(promptA.title, "Node.js API Development");
    assert.equal(promptA.user.toString(), userA._id.toString());
    assert.equal(promptA.currentVersion, 1);
    assert.equal(
      promptA.collectionId._id.toString(),
      collectionA._id.toString()
    );
  });

  // 2. Verify the initial version.
  await test("Create initial version 1 automatically", async () => {
    const version = await PromptVersion.findOne({
      prompt: promptA._id,
      user: userA._id,
      versionNumber: 1,
    }).lean();

    assert.ok(version);
    assert.equal(version.content, promptA.content);
    assert.equal(version.source, "original");
    assert.equal(version.changeNote, "Initial prompt.");
  });

  // 3. Create a prompt belonging to another user.
  await test("Create a second user's private prompt", async () => {
    const result = await promptLibraryService.createPrompt(
      {
        title: "Private Writing Prompt",
        description: "A private writing prompt.",
        category: "writing",
        content: "Write a professional article about technology.",
        tags: ["writing"],
        source: "edited",
      },
      userB._id
    );

    promptB = result.prompt;
    testPrompts.push(promptB._id);

    assert.equal(promptB.user.toString(), userB._id.toString());
    assert.equal(promptB.currentVersion, 1);
  });

  // 4. Create another prompt for user A.
  await test("Create another prompt for filtering tests", async () => {
    const result = await promptLibraryService.createPrompt(
      {
        title: "JavaScript Learning Guide",
        description: "Learn JavaScript fundamentals.",
        category: "education",
        content: "Explain JavaScript variables, functions, and objects.",
        tags: ["javascript", "learning"],
        source: "optimized",
      },
      userA._id
    );

    promptC = result.prompt;
    testPrompts.push(promptC._id);

    assert.equal(promptC.currentVersion, 1);
  });

  // 5. List prompts with ownership isolation.
  await test("List prompts returns only the owner's prompts", async () => {
    const result = await promptLibraryService.getPrompts({
      userId: userA._id,
    });

    assert.equal(result.prompts.length, 2);

    assert.ok(
      result.prompts.every(
        (prompt) => prompt.user.toString() === userA._id.toString()
      )
    );
  });

  // 6. Search prompts.
  await test("Search prompts by title", async () => {
    const result = await promptLibraryService.getPrompts({
      userId: userA._id,
      search: "Node.js",
    });

    assert.equal(result.prompts.length, 1);
    assert.equal(result.prompts[0]._id.toString(), promptA._id.toString());
  });

  // 7. Search with regex-like input.
  await test("Search safely handles regex special characters", async () => {
    const result = await promptLibraryService.getPrompts({
      userId: userA._id,
      search: "[.*",
    });

    assert.equal(result.prompts.length, 0);
  });

  // 8. Category filter.
  await test("Filter prompts by category", async () => {
    const result = await promptLibraryService.getPrompts({
      userId: userA._id,
      category: "education",
    });

    assert.equal(result.prompts.length, 1);
    assert.equal(result.prompts[0]._id.toString(), promptC._id.toString());
  });

  // 9. Favorite filter and favorite service method.
  await test("Update favorite status and filter favorite prompts", async () => {
    const updatedPrompt = await promptLibraryService.updatePromptFavorite(
      promptA._id.toString(),
      true,
      userA._id
    );

    assert.equal(updatedPrompt.isFavorite, true);

    const result = await promptLibraryService.getPrompts({
      userId: userA._id,
      favorite: "true",
    });

    assert.equal(result.prompts.length, 1);
    assert.equal(result.prompts[0]._id.toString(), promptA._id.toString());

    const unfavoritedPrompt =
      await promptLibraryService.updatePromptFavorite(
        promptA._id.toString(),
        false,
        userA._id
      );

    assert.equal(unfavoritedPrompt.isFavorite, false);
  });

  // 10. Collection filter.
  await test("Filter prompts by collection", async () => {
    const result = await promptLibraryService.getPrompts({
      userId: userA._id,
      collectionId: collectionA._id.toString(),
    });

    assert.equal(result.prompts.length, 1);
    assert.equal(result.prompts[0]._id.toString(), promptA._id.toString());
  });

  // 11. Reject another user's collection.
  await test("Reject assignment to another user's collection", async () => {
    const beforeCount = await Prompt.countDocuments({
      user: userA._id,
    });

    await expectApiError(
      () =>
        promptLibraryService.createPrompt(
          {
            title: "Unauthorized Collection Test",
            content: "This prompt must not be created.",
            collectionId: collectionB._id.toString(),
          },
          userA._id
        ),
      404
    );

    const afterCount = await Prompt.countDocuments({
      user: userA._id,
    });

    assert.equal(afterCount, beforeCount);
  });

  // 12. Retrieve a prompt by ID.
  await test("Retrieve an owned prompt by ID", async () => {
    const result = await promptLibraryService.getPromptById(
      promptA._id.toString(),
      userA._id
    );

    assert.equal(result._id.toString(), promptA._id.toString());
    assert.equal(result.title, "Node.js API Development");
  });

  // 13. Reject access to another user's prompt.
  await test("Reject retrieval of another user's prompt", async () => {
    await expectApiError(
      () =>
        promptLibraryService.getPromptById(
          promptB._id.toString(),
          userA._id
        ),
      404
    );
  });

  // 14. Pagination.
  await test("Return correct pagination metadata", async () => {
    const result = await promptLibraryService.getPrompts({
      userId: userA._id,
      page: 1,
      limit: 1,
    });

    assert.equal(result.prompts.length, 1);
    assert.equal(result.pagination.total, 2);
    assert.equal(result.pagination.page, 1);
    assert.equal(result.pagination.limit, 1);
    assert.equal(result.pagination.totalPages, 2);
    assert.equal(result.pagination.hasNextPage, true);
    assert.equal(result.pagination.hasPreviousPage, false);
  });

  // 15. Empty results for another user's private data.
  await test("Return empty results for unrelated user's prompts", async () => {
    const result = await promptLibraryService.getPrompts({
      userId: userB._id,
      search: "Node.js API Development",
    });

    assert.equal(result.prompts.length, 0);
    assert.equal(result.pagination.total, 0);
  });

  // 16. Update prompt metadata.
  await test("Update prompt metadata without creating a new version", async () => {
    const updatedPrompt = await promptLibraryService.updatePromptMetadata(
      promptA._id.toString(),
      {
        title: "Advanced Node.js API Development",
        description: "An advanced prompt for secure REST API development.",
        category: "development",
        tags: ["nodejs", "express", "security"],
      },
      userA._id
    );

    assert.equal(updatedPrompt.title, "Advanced Node.js API Development");
    assert.equal(
      updatedPrompt.description,
      "An advanced prompt for secure REST API development."
    );
    assert.deepEqual(updatedPrompt.tags, [
      "nodejs",
      "express",
      "security",
    ]);

    assert.equal(updatedPrompt.currentVersion, 1);

    const versionCount = await PromptVersion.countDocuments({
      prompt: promptA._id,
      user: userA._id,
    });

    assert.equal(versionCount, 1);
  });

  // 17. Reject metadata updates using another user's collection.
  await test("Reject assigning another user's collection during metadata update", async () => {
    await expectApiError(
      () =>
        promptLibraryService.updatePromptMetadata(
          promptA._id.toString(),
          {
            collectionId: collectionB._id.toString(),
          },
          userA._id
        ),
      404
    );

    const unchangedPrompt = await Prompt.findById(promptA._id).lean();

    assert.equal(
      unchangedPrompt.collectionId.toString(),
      collectionA._id.toString()
    );
  });

  // 18. Reject metadata updates to another user's prompt.
  await test("Reject metadata updates to another user's prompt", async () => {
    await expectApiError(
      () =>
        promptLibraryService.updatePromptMetadata(
          promptB._id.toString(),
          {
            title: "Unauthorized Update",
          },
          userA._id
        ),
      404
    );
  });

  // 19. Update prompt content and create a new version.
  await test("Update prompt content and automatically create version 2", async () => {
    const newContent =
      "Design an advanced REST API using Node.js, Express, MongoDB, and secure authentication.";

    const result = await promptLibraryService.updatePromptContent(
      promptA._id.toString(),
      {
        content: newContent,
        source: "optimized",
        changeNote: "Improved technical details and security requirements.",
      },
      userA._id
    );

    assert.equal(result.prompt.content, newContent);
    assert.equal(result.prompt.currentVersion, 2);

    assert.equal(result.version.versionNumber, 2);
    assert.equal(result.version.content, newContent);
    assert.equal(result.version.source, "optimized");
    assert.equal(
      result.version.changeNote,
      "Improved technical details and security requirements."
    );
  });

  // 20. Verify previous versions remain unchanged.
  await test("Preserve version 1 after updating prompt content", async () => {
    const originalVersion = await PromptVersion.findOne({
      prompt: promptA._id,
      user: userA._id,
      versionNumber: 1,
    }).lean();

    const latestVersion = await PromptVersion.findOne({
      prompt: promptA._id,
      user: userA._id,
      versionNumber: 2,
    }).lean();

    assert.equal(
      originalVersion.content,
      "Design a secure REST API using Node.js and Express."
    );

    assert.equal(
      latestVersion.content,
      "Design an advanced REST API using Node.js, Express, MongoDB, and secure authentication."
    );

    assert.notEqual(originalVersion.content, latestVersion.content);
  });


  // 21. Retrieve prompt version history.
  await test("Retrieve all versions belonging to an owned prompt", async () => {
    const result = await promptLibraryService.getPromptVersions({
      promptId: promptA._id.toString(),
      userId: userA._id,
    });

    assert.equal(result.versions.length, 2);
    assert.equal(result.pagination.total, 2);

    assert.ok(
      result.versions.every(
        (version) =>
          version.prompt.toString() === promptA._id.toString() &&
          version.user.toString() === userA._id.toString()
      )
    );
  });

  // 22. Verify newest-first sorting.
  await test("Sort version history from newest to oldest", async () => {
    const result = await promptLibraryService.getPromptVersions({
      promptId: promptA._id.toString(),
      userId: userA._id,
      sort: "newest",
    });

    assert.equal(result.versions[0].versionNumber, 2);
    assert.equal(result.versions[1].versionNumber, 1);
  });

  // 23. Verify oldest-first sorting.
  await test("Sort version history from oldest to newest", async () => {
    const result = await promptLibraryService.getPromptVersions({
      promptId: promptA._id.toString(),
      userId: userA._id,
      sort: "oldest",
    });

    assert.equal(result.versions[0].versionNumber, 1);
    assert.equal(result.versions[1].versionNumber, 2);
  });

  // 24. Verify version history pagination.
  await test("Paginate version history correctly", async () => {
    const result = await promptLibraryService.getPromptVersions({
      promptId: promptA._id.toString(),
      userId: userA._id,
      page: 1,
      limit: 1,
    });

    assert.equal(result.versions.length, 1);
    assert.equal(result.versions[0].versionNumber, 2);
    assert.equal(result.pagination.total, 2);
    assert.equal(result.pagination.page, 1);
    assert.equal(result.pagination.limit, 1);
    assert.equal(result.pagination.totalPages, 2);
    assert.equal(result.pagination.hasNextPage, true);
    assert.equal(result.pagination.hasPreviousPage, false);
  });

  // 25. Reject access to another user's version history.
  await test("Reject version history access to another user's prompt", async () => {
    await expectApiError(
      () =>
        promptLibraryService.getPromptVersions({
          promptId: promptB._id.toString(),
          userId: userA._id,
        }),
      404
    );
  });

  // 26. Restore version 1 and create version 3.
  await test("Restore version 1 by creating a new version 3", async () => {
    const result = await promptLibraryService.restorePromptVersion(
      promptA._id.toString(),
      1,
      "Restored the original API design.",
      userA._id
    );

    assert.equal(result.prompt.currentVersion, 3);

    assert.equal(
      result.prompt.content,
      "Design a secure REST API using Node.js and Express."
    );

    assert.equal(result.version.versionNumber, 3);

    assert.equal(
      result.version.content,
      "Design a secure REST API using Node.js and Express."
    );

    assert.equal(result.version.source, "restored");

    assert.equal(
      result.version.changeNote,
      "Restored the original API design."
    );
  });

  // 27. Verify the restored version was added to history.
  await test("Include restored version in version history", async () => {
    const result = await promptLibraryService.getPromptVersions({
      promptId: promptA._id.toString(),
      userId: userA._id,
      sort: "newest",
    });

    assert.equal(result.pagination.total, 3);
    assert.equal(result.versions[0].versionNumber, 3);
    assert.equal(result.versions[0].source, "restored");
  });

  // 28. Verify historical versions remain immutable after restoration.
  await test("Preserve original versions after restoration", async () => {
    const [version1, version2, version3] = await Promise.all([
      PromptVersion.findOne({
        prompt: promptA._id,
        user: userA._id,
        versionNumber: 1,
      }).lean(),

      PromptVersion.findOne({
        prompt: promptA._id,
        user: userA._id,
        versionNumber: 2,
      }).lean(),

      PromptVersion.findOne({
        prompt: promptA._id,
        user: userA._id,
        versionNumber: 3,
      }).lean(),
    ]);

    assert.equal(
      version1.content,
      "Design a secure REST API using Node.js and Express."
    );

    assert.equal(
      version2.content,
      "Design an advanced REST API using Node.js, Express, MongoDB, and secure authentication."
    );

    assert.equal(version3.content, version1.content);

    assert.equal(version1.source, "original");
    assert.equal(version2.source, "optimized");
    assert.equal(version3.source, "restored");
  });

  // 29. Reject restoration of another user's prompt.
  await test("Reject restoring another user's prompt", async () => {
    await expectApiError(
      () =>
        promptLibraryService.restorePromptVersion(
          promptB._id.toString(),
          1,
          "Unauthorized restore attempt.",
          userA._id
        ),
      404
    );

    const unchangedPrompt = await Prompt.findById(promptB._id).lean();

    assert.equal(unchangedPrompt.currentVersion, 1);
  });

  // 30. Reject restoration of a nonexistent version.
  await test("Reject restoring a nonexistent version", async () => {
    await expectApiError(
      () =>
        promptLibraryService.restorePromptVersion(
          promptA._id.toString(),
          99,
          "Invalid version test.",
          userA._id
        ),
      404
    );

    const unchangedPrompt = await Prompt.findById(promptA._id).lean();

    assert.equal(unchangedPrompt.currentVersion, 3);
  });


  // 21. Reject content updates to another user's prompt.
  await test("Reject content updates to another user's prompt", async () => {
    await expectApiError(
      () =>
        promptLibraryService.updatePromptContent(
          promptB._id.toString(),
          {
            content: "Unauthorized content modification attempt.",
            source: "edited",
            changeNote: "Unauthorized test.",
          },
          userA._id
        ),
      404
    );
  });

  // 22. Reject favorite updates to another user's prompt.
  await test("Reject favorite updates to another user's prompt", async () => {
    await expectApiError(
      () =>
        promptLibraryService.updatePromptFavorite(
          promptB._id.toString(),
          true,
          userA._id
        ),
      404
    );
  });

  // 23. Delete a prompt and its version history.
  await test("Delete prompt and all associated versions", async () => {
    const result = await promptLibraryService.deletePrompt(
      promptC._id.toString(),
      userA._id
    );

    assert.equal(result.deleted, true);
    assert.equal(result.promptId.toString(), promptC._id.toString());

    const deletedPrompt = await Prompt.findById(promptC._id);

    const remainingVersions = await PromptVersion.countDocuments({
      prompt: promptC._id,
    });

    assert.equal(deletedPrompt, null);
    assert.equal(remainingVersions, 0);
  });

  // 24. Reject deletion of another user's prompt.
  await test("Reject deletion of another user's prompt", async () => {
    await expectApiError(
      () =>
        promptLibraryService.deletePrompt(
          promptB._id.toString(),
          userA._id
        ),
      404
    );

    const existingPrompt = await Prompt.findById(promptB._id);

    assert.ok(existingPrompt);
  });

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
