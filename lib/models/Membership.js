import mongoose, { Schema } from "mongoose";

const membershipSchema = new Schema(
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
    nickname: {
      type: String,
      trim: true,
      maxlength: 40,
      default: null,
    },
    role: {
      type: String,
      enum: ["owner", "member"],
      default: "member",
      required: true,
    },
  },
  {
    timestamps: { createdAt: "joinedAt", updatedAt: false },
  },
);

membershipSchema.index({ circleId: 1, userId: 1 }, { unique: true });

export const Membership =
  mongoose.models.Membership || mongoose.model("Membership", membershipSchema);
