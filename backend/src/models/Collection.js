
import mongoose from "mongoose";

const collectionSchema = new mongoose.Schema(
  {
    // User who owns this collection.
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Collection owner is required."],
      index: true,
    },

    // Collection display name.
    name: {
      type: String,
      required: [true, "Collection name is required."],
      trim: true,
      minlength: [2, "Collection name must contain at least 2 characters."],
      maxlength: [50, "Collection name cannot exceed 50 characters."],
    },

    // Optional collection description.
    description: {
      type: String,
      trim: true,
      maxlength: [
        300,
        "Collection description cannot exceed 300 characters.",
      ],
      default: "",
    },

    // Collection accent color.
    color: {
      type: String,
      match: [
        /^#[0-9A-Fa-f]{6}$/,
        "Collection color must be a valid hexadecimal color.",
      ],
      default: "#6366f1",
    },
  },
  {
    timestamps: true,
  }
);

// A user cannot create two collections with the same name.
collectionSchema.index(
  { user: 1, name: 1 },
  { unique: true }
);

// Efficient user-specific collection queries.
collectionSchema.index({
  user: 1,
  updatedAt: -1,
});

const Collection = mongoose.model("Collection", collectionSchema);

export default Collection;
