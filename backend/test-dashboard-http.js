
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
const request = async (path, { token, method = "GET" } = {}) => {
  const headers = {};

  if (token) {
    headers.Cookie = `accessToken=${token}`;
  }

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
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
  console.log("Starting Dashboard HTTP tests...\n");

  // Create two isolated test users.
  [userA, userB] = await User.create([
    {
      name: "Dashboard HTTP User A",
      email: `dashboard-http-a-${testId}@example.com`,
      password: "TestPassword123!",
    },
    {
      name: "Dashboard HTTP User B",
      email: `dashboard-http-b-${testId}@example.com`,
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

  // 1. Reject unauthenticated dashboard requests.
  await test("Reject dashboard requests without authentication", async () => {
    const response = await request("/api/v1/dashboard/overview");

    assert.equal(response.status, 401);
    assert.equal(response.body.success, false);
  });

  // 2. Retrieve dashboard overview.
  await test("Retrieve dashboard overview successfully", async () => {
    const response = await request("/api/v1/dashboard/overview", {
      token: tokenA,
    });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    const overview = response.body.data.overview;

    assert.ok(overview);
    assert.equal(overview.totalPrompts, 0);
    assert.equal(overview.favoritePrompts, 0);
    assert.equal(overview.totalCollections, 0);
    assert.equal(overview.totalVersions, 0);
  });

  // 3. Retrieve category breakdown.
  await test("Retrieve dashboard category breakdown", async () => {
    const response = await request("/api/v1/dashboard/categories", {
      token: tokenA,
    });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);

    const categories = response.body.data.categories;

    assert.ok(Array.isArray(categories));
    assert.ok(categories.length > 0);

    assert.ok(
      categories.every(
        (item) =>
          typeof item.category === "string" &&
          typeof item.count === "number"
      )
    );
  });

  // 4. Retrieve recent prompts.
  await test("Retrieve recent prompts successfully", async () => {
    const response = await request("/api/v1/dashboard/recent-prompts", {
      token: tokenA,
    });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.ok(Array.isArray(response.body.data.prompts));
    assert.equal(response.body.data.prompts.length, 0);
  });

  // 5. Retrieve recent activity.
  await test("Retrieve recent activity successfully", async () => {
    const response = await request("/api/v1/dashboard/activity", {
      token: tokenA,
    });

    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
    assert.ok(Array.isArray(response.body.data.activities));
    assert.equal(response.body.data.activities.length, 0);
  });

  // 6. Create separate dashboard data for both users.
  await test("Create isolated dashboard data for two users", async () => {
    const collectionA = await Collection.create({
      user: userA._id,
      name: `Dashboard Collection A ${testId}`,
    });

    const collectionB = await Collection.create({
      user: userB._id,
      name: `Dashboard Collection B ${testId}`,
    });

    const promptA = await Prompt.create({
      user: userA._id,
      title: `Dashboard Prompt A ${testId}`,
      content: "Prompt belonging to user A.",
      category: "development",
      isFavorite: true,
      collectionId: collectionA._id,
      currentVersion: 1,
    });

    const promptB = await Prompt.create({
      user: userB._id,
      title: `Private Dashboard Prompt B ${testId}`,
      content: "Prompt belonging to user B.",
      category: "business",
      collectionId: collectionB._id,
      currentVersion: 1,
    });

    await PromptVersion.create([
      {
        prompt: promptA._id,
        user: userA._id,
        versionNumber: 1,
        content: promptA.content,
        source: "original",
        changeNote: "Initial version.",
      },
      {
        prompt: promptB._id,
        user: userB._id,
        versionNumber: 1,
        content: promptB.content,
        source: "original",
        changeNote: "Initial version.",
      },
    ]);
  });

  // 7. Verify overview ownership isolation.
  await test("Dashboard overview includes only the authenticated user's data", async () => {
    const response = await request("/api/v1/dashboard/overview", {
      token: tokenA,
    });

    assert.equal(response.status, 200);

    const overview = response.body.data.overview;

    assert.equal(overview.totalPrompts, 1);
    assert.equal(overview.favoritePrompts, 1);
    assert.equal(overview.totalCollections, 1);
    assert.equal(overview.totalVersions, 1);
  });

  // 8. Verify category breakdown ownership isolation.
  await test("Category breakdown excludes another user's prompts", async () => {
    const response = await request("/api/v1/dashboard/categories", {
      token: tokenA,
    });

    assert.equal(response.status, 200);

    const categories = response.body.data.categories;

    const development = categories.find(
      (item) => item.category === "development"
    );

    const business = categories.find(
      (item) => item.category === "business"
    );

    assert.equal(development?.count, 1);
    assert.equal(business?.count, 0);
  });

  // 9. Verify recent prompt ownership and collection details.
  await test("Recent prompts include only owned prompts and collection details", async () => {
    const response = await request("/api/v1/dashboard/recent-prompts", {
      token: tokenA,
    });

    assert.equal(response.status, 200);

    const prompts = response.body.data.prompts;

    assert.equal(prompts.length, 1);
    assert.ok(prompts[0].title.startsWith("Dashboard Prompt A"));

    assert.ok(prompts[0].collectionId);
    assert.ok(prompts[0].collectionId.name);
    assert.ok(prompts[0].collectionId.color);
  });

  // 10. Verify recent activity ownership and populated prompt details.
  await test("Recent activity includes only owned versions and prompt details", async () => {
    const response = await request("/api/v1/dashboard/activity", {
      token: tokenA,
    });

    assert.equal(response.status, 200);

    const activities = response.body.data.activities;

    assert.equal(activities.length, 1);
    assert.equal(activities[0].versionNumber, 1);
    assert.equal(activities[0].source, "original");

    assert.ok(activities[0].prompt);
    assert.ok(
      activities[0].prompt.title.startsWith("Dashboard Prompt A")
    );
  });

  // 11. Verify the second user sees only their own data.
  await test("Another user receives their own isolated dashboard data", async () => {
    const response = await request("/api/v1/dashboard/overview", {
      token: tokenB,
    });

    assert.equal(response.status, 200);

    const overview = response.body.data.overview;

    assert.equal(overview.totalPrompts, 1);
    assert.equal(overview.favoritePrompts, 0);
    assert.equal(overview.totalCollections, 1);
    assert.equal(overview.totalVersions, 1);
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

  console.log("\n========== DASHBOARD HTTP TEST SUMMARY ==========");
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Total:  ${passed + failed}`);
  console.log("=================================================");

  if (failed > 0) {
    process.exitCode = 1;
  }
}
