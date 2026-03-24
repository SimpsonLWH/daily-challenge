import { DailyEntry } from "./models/DailyEntry";
import { Membership } from "./models/Membership";
import { User } from "./models/User";
import {
  computeMissed,
  getDailyTargetForCircle,
  getPeriodLengthDays,
  roundCurrency,
  settleDayForMembers,
} from "./circle-math";
import { daysIntoChallenge, toDateKey } from "./date";

function listChallengeDates(circle) {
  const today = new Date();
  const start = new Date(circle.startDate);
  const totalDays = Math.min(
    circle.durationDays,
    Math.max(1, daysIntoChallenge(start)),
  );
  const keys = [];

  for (let offset = 0; offset < totalDays; offset += 1) {
    const current = new Date(start);
    current.setDate(start.getDate() + offset);
    if (current > today) {
      break;
    }
    keys.push(toDateKey(current));
  }

  return keys;
}

function startDateOfCurrentPeriod(goalPeriod, now = new Date()) {
  const date = new Date(now);
  if (goalPeriod === "monthly") {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }
  if (goalPeriod === "weekly") {
    const weekday = date.getDay();
    const mondayOffset = weekday === 0 ? -6 : 1 - weekday;
    date.setDate(date.getDate() + mondayOffset);
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function endDateOfCurrentPeriod(goalPeriod, periodStart) {
  const start = new Date(periodStart);
  if (goalPeriod === "monthly") {
    return new Date(start.getFullYear(), start.getMonth() + 1, 1);
  }
  if (goalPeriod === "weekly") {
    return new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
  }
  return new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
}

export async function getCircleStats(circle) {
  const memberships = await Membership.find({ circleId: circle._id }).lean();

  const userIds = memberships.map((m) => m.userId);
  const users = await User.find({ _id: { $in: userIds } }).lean();
  const userById = new Map(users.map((u) => [String(u._id), u]));

  const dateKeys = listChallengeDates(circle);
  const entries = await DailyEntry.find({
    circleId: circle._id,
    date: { $in: dateKeys },
  }).lean();

  const byDateThenUser = new Map();
  for (const entry of entries) {
    byDateThenUser.set(
      `${entry.date}:${String(entry.userId)}`,
      Number(entry.count || 0),
    );
  }

  const totalsByUser = new Map();
  const dailyTarget = getDailyTargetForCircle(circle);

  for (const membership of memberships) {
    totalsByUser.set(String(membership.userId), {
      userId: String(membership.userId),
      name:
        userById.get(String(membership.userId))?.displayName ||
        userById.get(String(membership.userId))?.username ||
        "Unknown",
      avatarUrl: userById.get(String(membership.userId))?.avatarUrl || null,
      role: membership.role,
      totalPushups: 0,
      totalMissed: 0,
      totalOwed: 0,
      totalEarned: 0,
      netBalance: 0,
    });
  }

  for (const dateKey of dateKeys) {
    const countsByUser = new Map();
    for (const membership of memberships) {
      const userId = String(membership.userId);
      const count = Number(byDateThenUser.get(`${dateKey}:${userId}`) || 0);
      countsByUser.set(userId, count);
      const bucket = totalsByUser.get(userId);
      bucket.totalPushups += count;
      bucket.totalMissed += computeMissed(dailyTarget, count);
    }

    const settlement = settleDayForMembers({
      circle,
      memberIds: userIds,
      countsByUser,
    });

    for (const [userId, amounts] of settlement.totalsByUser.entries()) {
      const bucket = totalsByUser.get(userId);
      bucket.totalOwed += amounts.owed;
      bucket.totalEarned += amounts.earned;
      bucket.netBalance += amounts.earned - amounts.owed;
    }
  }

  const members = [...totalsByUser.values()].map((member) => ({
    ...member,
    totalOwed: roundCurrency(member.totalOwed),
    totalEarned: roundCurrency(member.totalEarned),
    netBalance: roundCurrency(member.netBalance),
  }));

  members.sort((a, b) => b.totalPushups - a.totalPushups);

  const groupTotalPushups = members.reduce(
    (acc, item) => acc + item.totalPushups,
    0,
  );
  const groupTotalOwed = roundCurrency(
    members.reduce((acc, item) => acc + item.totalOwed, 0),
  );
  const groupTotalEarned = roundCurrency(
    members.reduce((acc, item) => acc + item.totalEarned, 0),
  );

  const now = new Date();
  const periodStart = startDateOfCurrentPeriod(
    circle.goalPeriod || "daily",
    now,
  );
  const periodStartKey = toDateKey(periodStart);
  const periodEntries = entries.filter((entry) => entry.date >= periodStartKey);
  const periodProgressCount = periodEntries.reduce(
    (acc, entry) => acc + Number(entry.count || 0),
    0,
  );
  const periodTargetTotal =
    Number(circle.periodTarget || circle.dailyTarget || 0) * members.length;
  const periodLengthDays = getPeriodLengthDays(circle.goalPeriod || "daily");
  const periodEnd = endDateOfCurrentPeriod(
    circle.goalPeriod || "daily",
    periodStart,
  );
  const periodMsLeft = Math.max(0, periodEnd.getTime() - now.getTime());
  const periodHoursLeft = periodMsLeft / (60 * 60 * 1000);
  const periodDayIndex =
    circle.goalPeriod === "daily"
      ? 1
      : Math.min(
          periodLengthDays,
          Math.max(
            1,
            Math.floor((now - periodStart) / (24 * 60 * 60 * 1000)) + 1,
          ),
        );

  const todayKey = toDateKey();
  const todaySettlement = settleDayForMembers({
    circle,
    memberIds: userIds,
    countsByUser: new Map(
      memberships.map((membership) => {
        const userId = String(membership.userId);
        return [
          userId,
          Number(byDateThenUser.get(`${todayKey}:${userId}`) || 0),
        ];
      }),
    ),
  });

  const todayTallies = memberships.map((membership) => {
    const userId = String(membership.userId);
    const values = todaySettlement.totalsByUser.get(userId);
    const user = userById.get(userId);
    return {
      userId,
      name: user?.displayName || user?.username || "Unknown",
      count: values?.count || 0,
      owed: values?.owed || 0,
      earned: values?.earned || 0,
      complete: Boolean(values?.complete),
    };
  });

  return {
    members,
    groupTotalPushups,
    groupTotalOwed,
    groupTotalEarned,
    groupTotalNet: roundCurrency(groupTotalEarned - groupTotalOwed),
    dailyTarget,
    periodProgressCount,
    periodTargetTotal,
    periodDayIndex,
    periodLengthDays,
    periodHoursLeft,
    today: {
      key: todayKey,
      totalOwed: todaySettlement.totalOwed,
      completerCount: todaySettlement.completerCount,
      tallies: todayTallies,
    },
  };
}
