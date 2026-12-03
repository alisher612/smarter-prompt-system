
import "dotenv/config";

import assert from "node:assert/strict";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

import app from "./src/app.js";
import env from "./src/config/env.js";

import User from "./src/models/User.js";
import Collection from "./src/models/Collection.js";
import Prompt from "./src/models/Prompt.js";
import PromptVersion from "./src/models/PromptVersion.js";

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

let collectionId;
let promptId;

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

// Send an HTTP request to Express.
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

// Generate a JWT compatible with authMiddleware.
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
  console.log("Starting Collection HTTP tests...\n");

  // Create two isolated test users.
  [userA, userB] = await User.create([
    {
      name: "Collection HTTP User A",
      email: `collection-http-a-${testId}@example.com`,
      password: "TestPassword123!",
    },
    {
      name: "Collection HTTP User B",
      email: `collection-http-b-${testId}@example.com`,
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
    const response = await request("/api/v1/collections");

    assert.equal(response.status, 401);
    assert.equal(response.body.success, false);
  });

  // 2. Reject invalid collection creation.
  await test("Reject collection creation with invalid input", async () => {
    const response = await request("/api/v1/collections", {
      method: "POST",
      token: tokenA,
      body: {
        name: "A",
        color: "blue",
      },
    });

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
  });

  // 3. Create a collection.
  await test("Create a collection successfully", async () => {
    const response = await request("/api/v1/collections", {
      method: "POST",
      token: tokenA,
      body: {
        name: `Development ${testId}`,
        description: "Development prompts and resources.",
        color: "#6366f1",
      },
    });

    assert.equal(response.status, 201);
    assert.equal(response.body.success, true);

    const collection = response.body.data.collection;

    assert.ok(collection);
    assert.ok(collection._id);
    assert.equal(collection.name, `Development ${testId}`);
    assert.equal(collection.user.toString(), userA._id.toString());

    collectionId = collection._id;
  });

  // 4. Create another user's collection.
  await test("Create a separate collection for another user", async () => {
    const response = await request("/api/v1/collections", {
      method: "POST",
      token: tokenB,
      body: {
        name: `Private ${testId}`,
      },
    });

    assert.equal(response.status, 201);
    assert.equal(response.body.success, true);
  });

  // 5. List collections with ownership isolation.
  await test("Retrieve only the authenticated user's collections", async () => {
    const response = await request("/api/v1/collections", {
      token: tokenA,
    });

    assert.equal(response.status, 200);

    const collections = response.body.data.collections;

    assert.ok(Array.isArray(collections));
    assert.ok(
      collections.some(
        (collection) => collection._id === collectionId
      )
    );

    assert.equal(
      collections.some(
        (collection) => collection.name === `Private ${testId}`
      ),
      false
    );
  });

  // 6. Search collections.
  await test("Search collections by name", async () => {
    const response = await request(
      `/api/v1/collections?search=${encodeURIComponent(`Development ${testId}`)}`,
      {
        token: tokenA,
      }
    );

    assert.equal(response.status, 200);

    const collections = response.body.data.collections;

    assert.ok(Array.isArray(collections));
    assert.ok(
      collections.some(
        (collection) => collection._id === collectionId
      )
    );
  });

  // 7. Retrieve one collection.
  await test("Retrieve a collection by ID", async () => {
    const response = await request(
      `/api/v1/collections/${collectionId}`,
      {
        token: tokenA,
      }
    );

    assert.equal(response.status, 200);
    assert.equal(
      response.body.data.collection._id,
      collectionId
    );
  });

  // 8. Update collection metadata.
  await test("Update collection metadata successfully", async () => {
    const response = await request(
      `/api/v1/collections/${collectionId}`,
      {
        method: "PATCH",
        token: tokenA,
        body: {
          name: `Updated Development ${testId}`,
          description: "Updated collection description.",
          color: "#10b981",
        },
      }
    );

    assert.equal(response.status, 200);

    const collection = response.body.data.collection;

    assert.equal(
      collection.name,
      `Updated Development ${testId}`
    );

    assert.equal(
      collection.description,
      "Updated collection description."
    );

    assert.equal(collection.color, "#10b981");
  });

  // 9. Reject access by another user.
  await test("Prevent another user from accessing the collection", async () => {
    const response = await request(
      `/api/v1/collections/${collectionId}`,
      {
        token: tokenB,
      }
    );

    assert.equal(response.status, 404);
    assert.equal(response.body.success, false);
  });

  // 10. Reject invalid collection IDs.
  await test("Reject an invalid collection ID", async () => {
    const response = await request(
      "/api/v1/collections/invalid-id",
      {
        token: tokenA,
      }
    );

    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
  });

  // 11. Create a prompt associated with the collection.
  await test("Create a prompt inside the collection", async () => {
    const response = await request("/api/v1/library", {
      method: "POST",
      token: tokenA,
      body: {
        title: "Collection Preservation Test",
        content: "This prompt must survive collection deletion.",
        collectionId,
        source: "original",
        changeNote: "Initial version.",
      },
    });

    assert.equal(response.status, 201);

    const prompt = response.body.data.prompt;

    assert.ok(prompt);
    assert.equal(
      prompt.collectionId._id,
      collectionId
    );

    promptId = prompt._id;
  });

  // 12. Delete collection while preserving its prompts.
  await test("Delete collection while preserving associated prompts", async () => {
    const response = await request(
      `/api/v1/collections/${collectionId}`,
      {
        method: "DELETE",
        token: tokenA,
      }
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.equal(response.body.data.deleted, true);

    // Collection must no longer exist.
    const deletedCollection = await Collection.findById(collectionId);

    assert.equal(deletedCollection, null);

    // Prompt must still exist but become unassigned.
    const preservedPrompt = await Prompt.findById(promptId);

    assert.ok(preservedPrompt);
    assert.equal(preservedPrompt.collectionId, null);

    // Its original version history must remain intact.
    const versions = await PromptVersion.find({
      prompt: promptId,
      user: userA._id,
    });

    assert.equal(versions.length, 1);
    assert.equal(versions[0].versionNumber, 1);
  });

  // 13. Reject retrieval after deletion.
  await test("Reject retrieval of a deleted collection", async () => {
    const response = await request(
      `/api/v1/collections/${collectionId}`,
      {
        token: tokenA,
      }
    );

    assert.equal(response.status, 404);
    assert.equal(response.body.success, false);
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
