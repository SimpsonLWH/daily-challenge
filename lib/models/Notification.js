import mongoose, { Schema } from "mongoose";

const notificationSchema = new Schema(
  {
    circleId: {
      type: Schema.Types.ObjectId,
      ref: "Circle",
      required: true,
      index: true,
    },
    actorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "member_joined",
        "goal_completed",
        "missed_goal",
        "evidence_added",
      ],
      required: true,
    },
    message: {
      type: String,
      required: true,
      maxlength: 240,
    },
    dedupeKey: {
      type: String,
      default: null,
      index: true,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  },
);

export const Notification =
  mongoose.models.Notification ||
  mongoose.model("Notification", notificationSchema);
