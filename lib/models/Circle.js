import mongoose, { Schema } from "mongoose";

const circleSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    circleCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 8,
      maxlength: 20,
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    durationDays: {
      type: Number,
      required: true,
      min: 1,
      default: 30,
    },
    goalPeriod: {
      type: String,
      enum: ["daily", "weekly", "monthly"],
      required: true,
      default: "daily",
    },
    periodTarget: {
      type: Number,
      required: true,
      min: 1,
      default: 100,
    },
    dailyTarget: {
      type: Number,
      required: true,
      min: 1,
      default: 100,
    },
    penaltyPerMiss: {
      type: Number,
      required: true,
      min: 0.01,
      default: 0.1,
    },
    currencyCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      minlength: 3,
      maxlength: 3,
      default: "HKD",
    },
    joinToken: {
      type: String,
      required: true,
      index: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
);

export const Circle =
  mongoose.models.Circle || mongoose.model("Circle", circleSchema);
