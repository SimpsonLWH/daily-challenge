import { connectToDatabase } from "./db";
import { Notification } from "./models/Notification";
import { User } from "./models/User";

export async function createCircleNotification({
  circleId,
  actorId,
  type,
  message,
  metadata = {},
  dedupeKey = null,
}) {
  await connectToDatabase();

  if (dedupeKey) {
    const existing = await Notification.findOne({ circleId, dedupeKey }).lean();
    if (existing) {
      await Notification.findByIdAndUpdate(existing._id, {
        $set: {
          message,
          metadata,
          actorId,
          type,
        },
      });
      return;
    }
  }

  await Notification.create({
    circleId,
    actorId,
    type,
    message,
    metadata,
    dedupeKey,
  });
}

export async function getCircleNotifications({ circleId, limit = 12 }) {
  await connectToDatabase();

  const notifications = await Notification.find({ circleId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  const actorIds = [
    ...new Set(notifications.map((item) => String(item.actorId))),
  ];
  const users = await User.find({ _id: { $in: actorIds } }).lean();
  const userById = new Map(users.map((user) => [String(user._id), user]));

  return notifications.map((item) => ({
    ...item,
    actorName:
      userById.get(String(item.actorId))?.displayName ||
      userById.get(String(item.actorId))?.username ||
      "Someone",
  }));
}
