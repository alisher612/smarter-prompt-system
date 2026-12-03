
import mongoose from "mongoose";

const adminOperationLockSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      default: "global",
    },

    revision: {
      type: Number,
      default: 0,
    },
  },
  {
    versionKey: false,
  }
);

const AdminOperationLock = mongoose.model(
  "AdminOperationLock",
  adminOperationLockSchema
);

export default AdminOperationLock;
