
import mongoose from "mongoose";

const aiUsageSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    dateKey: {
      type: String,
      required: true,
    },

    requestCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

aiUsageSchema.index(
  { user: 1, dateKey: 1 },
  { unique: true }
);

const AIUsage = mongoose.model("AIUsage", aiUsageSchema);

export default AIUsage;
