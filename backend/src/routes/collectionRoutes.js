
import { Router } from "express";

import collectionController from "../controllers/collectionController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = Router();

// All Collection routes require authentication.
router.use(authMiddleware.protect);

// Create a collection.
router.post(
  "/",
  collectionController.createCollection
);

// Get collections.
router.get(
  "/",
  collectionController.getCollections
);

// Get one collection.
router.get(
  "/:collectionId",
  collectionController.getCollectionById
);

// Update collection metadata.
router.patch(
  "/:collectionId",
  collectionController.updateCollection
);

// Delete a collection while preserving its prompts.
router.delete(
  "/:collectionId",
  collectionController.deleteCollection
);

export default router;
