
import "dotenv/config";

import assert from "node:assert/strict";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

import app from "./src/app.js";
import env from "./src/config/env.js";

import User from "./src/models/User.js";
import Prompt from "./src/models/Prompt.js";
import PromptVersion from "./src/models/PromptVersion.js";
import Collection from "./src/models/Collection.js";

const testId = Date.now();

const testUsers = [];

let server;
let baseUrl;
let passed = 0;
let failed = 0;

let userA;
let userB;

let tokenA;
let tokenB;

let promptId;
let promptVersionCount = 0;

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

// Send an HTTP request to the Express application.
const request = async (
  path,
  {
    method = "GET",
    token,
    body,
  } = {}
) => {
  const headers = {};

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Cookie = `accessToken=${token}`;
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await response.json();

  return {
    status: response.status,
    body: data,
  };
};

// Generate a JWT matching the authentication middleware.
const generateToken = (userId) => {
  return jwt.sign(
    {
      userId: userId.toString(),
    },
    env.JWT_SECRET,
    {
      expiresIn: env.JWT_EXPIRES_IN,
      algorithm: "HS256",
    }
  );
};

try {
  await mongoose.connect(env.MONGODB_URI);

  console.log("\nConnected to MongoDB.");
  console.log("Starting Prompt Library HTTP tests...\n");

  // Create two isolated test users.
  [userA, userB] = await User.create([
    {
      name: "Library HTTP User A",
      email: `library-http-a-${testId}@example.com`,
      password: "TestPassword123!",
    },
    {
      name: "Library HTTP User B",
      email: `library-http-b-${testId}@example.com`,
      password: "TestPassword123!",
    },
  ]);

  testUsers.push(userA._id, userB._id);

  tokenA = generateToken(userA._id);
  tokenB = generateToken(userB._id);

  // Start Express on an available local port.
  await new Promise((resolve, reject) => {
    server = app.listen(0, "127.0.0.1", resolve);
    server.once("error", reject);
  });

  baseUrl = `http://127.0.0.1:${server.address().port}`;

  console.log(`Test server running at ${baseUrl}\n`);

  // 1. Reject unauthenticated requests.
  await test("Reject requests without authentication", async () => {
    const response = await request("/api/v1/library");

    assert.equal(response.status, 401);
    assert.equal(response.body.success, false);
  });

  // 2. Reject invalid prompt creation.
  await test("Reject prompt creation with invalid input", async () => {
    const response = await request("/api/v1/library", {
      method: "POST",
      token: tokenA,
      body: {
        title: "AB",
        content: "",
      },
    });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
  });

  // 3. Create a saved prompt.
  await test("Create a saved prompt successfully", async () => {
    const response = await request("/api/v1/library", {
      method: "POST",
      token: tokenA,
      body: {
        title: "HTTP Integration Test Prompt",
        description: "Testing Prompt Library endpoints.",
        category: "development",
        content: "Create a REST API using Express and MongoDB.",
        tags: ["nodejs", "express"],
        source: "original",
        changeNote: "Initial version.",
      },
    });

    assert.equal(response.status, 201);
    assert.equal(response.body.success, true);

    const prompt = response.body.data.prompt;

    assert.ok(prompt);
    assert.ok(prompt._id);

    assert.equal(prompt.title, "HTTP Integration Test Prompt");
    assert.equal(prompt.currentVersion, 1);

    promptId = prompt._id;
  });

  // 4. List saved prompts.
  await test("Retrieve the authenticated user's saved prompts", async () => {
    const response = await request("/api/v1/library", {
      token: tokenA,
    });

    assert.equal(response.status, 200);

    const prompts = response.body.data.prompts;

    assert.ok(Array.isArray(prompts));
    assert.ok(
      prompts.some((prompt) => prompt._id === promptId)
    );
  });

  // 5. Retrieve one prompt.
  await test("Retrieve a saved prompt by ID", async () => {
    const response = await request(
      `/api/v1/library/${promptId}`,
      {
        token: tokenA,
      }
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.data.prompt._id, promptId);
  });

  // 6. Update prompt metadata.
  await test("Update prompt metadata successfully", async () => {
    const response = await request(
      `/api/v1/library/${promptId}/metadata`,
      {
        method: "PATCH",
        token: tokenA,
        body: {
          title: "Updated HTTP Integration Prompt",
          description: "Updated prompt description.",
          tags: ["nodejs", "mongodb"],
        },
      }
    );

    assert.equal(response.status, 200);

    assert.equal(
      response.body.data.prompt.title,
      "Updated HTTP Integration Prompt"
    );
  });

  // 7. Update prompt content.
  await test("Update prompt content and create a new version", async () => {
    const response = await request(
      `/api/v1/library/${promptId}/content`,
      {
        method: "PATCH",
        token: tokenA,
        body: {
          content: "Build a secure REST API with Express, MongoDB, and JWT.",
          source: "edited",
          changeNote: "Improved API requirements.",
        },
      }
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    const prompt = response.body.data.prompt;

    assert.equal(prompt.currentVersion, 2);
    assert.equal(
      prompt.content,
      "Build a secure REST API with Express, MongoDB, and JWT."
    );

    const versions = await PromptVersion.countDocuments({
      prompt: promptId,
      user: userA._id,
    });

    assert.equal(versions, 2);
    promptVersionCount = versions;
  });

  // 8. Retrieve version history.
  await test("Retrieve prompt version history", async () => {
    const response = await request(
      `/api/v1/library/${promptId}/versions?sort=oldest`,
      {
        token: tokenA,
      }
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    const versions = response.body.data.versions;

    assert.ok(Array.isArray(versions));
    assert.equal(versions.length, 2);
    assert.equal(versions[0].versionNumber, 1);
    assert.equal(versions[1].versionNumber, 2);
  });

  // 9. Restore the first version.
  await test("Restore an earlier version without overwriting history", async () => {
    const response = await request(
      `/api/v1/library/${promptId}/restore`,
      {
        method: "POST",
        token: tokenA,
        body: {
          versionNumber: 1,
          changeNote: "Restore initial version.",
        },
      }
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    const prompt = response.body.data.prompt;

    assert.equal(prompt.currentVersion, 3);
    assert.equal(
      prompt.content,
      "Create a REST API using Express and MongoDB."
    );

    const versions = await PromptVersion.find({
      prompt: promptId,
      user: userA._id,
    })
      .sort({ versionNumber: 1 })
      .lean();

    assert.equal(versions.length, 3);
    assert.equal(versions[0].versionNumber, 1);
    assert.equal(versions[1].versionNumber, 2);
    assert.equal(versions[2].versionNumber, 3);
    assert.equal(versions[2].source, "restored");

    // Restoring must not modify historical versions.
    assert.equal(
      versions[1].content,
      "Build a secure REST API with Express, MongoDB, and JWT."
    );
  });

  // 10. Update favorite status.
  await test("Update prompt favorite status", async () => {
    const response = await request(
      `/api/v1/library/${promptId}/favorite`,
      {
        method: "PATCH",
        token: tokenA,
        body: {
          isFavorite: true,
        },
      }
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.data.prompt.isFavorite, true);
  });

  // 11. Prevent access by another user.
  await test("Prevent another user from accessing the prompt", async () => {
    const response = await request(
      `/api/v1/library/${promptId}`,
      {
        token: tokenB,
      }
    );

    assert.equal(response.status, 404);
    assert.equal(response.body.success, false);
  });

  // 12. Reject invalid prompt IDs.
  await test("Reject an invalid prompt ID", async () => {
    const response = await request(
      "/api/v1/library/invalid-id",
      {
        token: tokenA,
      }
    );

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
  });

  // 13. Delete prompt and its versions.
  await test("Delete prompt and all associated versions", async () => {
    const response = await request(
      `/api/v1/library/${promptId}`,
      {
        method: "DELETE",
        token: tokenA,
      }
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.data.deleted, true);

    const deletedPrompt = await Prompt.findById(promptId);

    const remainingVersions = await PromptVersion.countDocuments({
      prompt: promptId,
    });

    assert.equal(deletedPrompt, null);
    assert.equal(remainingVersions, 0);
  });

} catch (error) {
  console.error("\nTest setup failed:", error);
  process.exitCode = 1;

} finally {
  console.log("\nCleaning up temporary test data...");

  try {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }

    if (testUsers.length > 0) {
      await PromptVersion.deleteMany({
        user: { $in: testUsers },
      });

      await Prompt.deleteMany({
        user: { $in: testUsers },
      });

      await Collection.deleteMany({
        user: { $in: testUsers },
      });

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

  console.log("\n========== HTTP TEST SUMMARY ==========");
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Total:  ${passed + failed}`);
  console.log("=======================================");

  if (failed > 0) {
    process.exitCode = 1;
  }
}
