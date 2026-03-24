import mongoose, { Schema } from "mongoose";

const evidenceSchema = new Schema(
  {
    dailyEntryId: {
      type: Schema.Types.ObjectId,
      ref: "DailyEntry",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["image", "video", "screenshot", "link", "pose_counter"],
      required: true,
    },
    url: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
);

export const Evidence =
  mongoose.models.Evidence || mongoose.model("Evidence", evidenceSchema);
