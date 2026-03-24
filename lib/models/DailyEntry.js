import mongoose, { Schema } from "mongoose";

const dailyEntrySchema = new Schema(
  {
    circleId: {
      type: Schema.Types.ObjectId,
      ref: "Circle",
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    date: {
      type: String,
      required: true,
    },
    count: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    notes: {
      type: String,
      default: null,
      maxlength: 400,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  },
);

dailyEntrySchema.index({ circleId: 1, userId: 1, date: 1 }, { unique: true });

export const DailyEntry =
  mongoose.models.DailyEntry || mongoose.model("DailyEntry", dailyEntrySchema);
