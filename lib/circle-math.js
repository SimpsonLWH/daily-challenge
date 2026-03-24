export function roundCurrency(value) {
  return Math.round(value * 100) / 100;
}

export function computeMissed(dailyTarget, count) {
  return Math.max(0, dailyTarget - count);
}

export function sanitizeCurrencyCode(value) {
  return String(value || "HKD")
    .trim()
    .toUpperCase()
    .slice(0, 3);
}

export function formatCurrency(value, currency = "HKD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: sanitizeCurrencyCode(currency),
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(roundCurrency(value));
}

export function getPeriodLengthDays(mode) {
  if (mode === "weekly") {
    return 7;
  }
  if (mode === "monthly") {
    return 30;
  }
  return 1;
}

export function getDailyTargetForCircle(circle) {
  const periodLength = getPeriodLengthDays(circle.goalPeriod || "daily");
  const target = Number(circle.periodTarget || circle.dailyTarget || 0);
  return Math.max(1, Math.ceil(target / periodLength));
}

export function computeOwedAmount(circle, count) {
  const targetPerDay = getDailyTargetForCircle(circle);
  const missed = computeMissed(targetPerDay, count);
  return roundCurrency(missed * Number(circle.penaltyPerMiss || 0.1));
}

export function isGoalCompleteForEntry(circle, count) {
  return Number(count || 0) >= getDailyTargetForCircle(circle);
}

export function settleDayForMembers({ circle, memberIds, countsByUser }) {
  const members = memberIds.map((id) => String(id));
  const totalsByUser = new Map();
  const completers = [];
  const owedByUser = new Map();

  for (const userId of members) {
    const count = Number(countsByUser.get(userId) || 0);
    const owed = computeOwedAmount(circle, count);
    const complete = isGoalCompleteForEntry(circle, count);
    totalsByUser.set(userId, {
      count,
      owed,
      earned: 0,
      complete,
    });

    if (complete) {
      completers.push(userId);
    }
    owedByUser.set(userId, owed);
  }

  const totalOwed = roundCurrency(
    [...owedByUser.values()].reduce((acc, amount) => acc + amount, 0),
  );

  if (completers.length > 0 && totalOwed > 0) {
    const share = roundCurrency(totalOwed / completers.length);
    let remaining = totalOwed;
    for (let index = 0; index < completers.length; index += 1) {
      const userId = completers[index];
      const earned =
        index === completers.length - 1 ? roundCurrency(remaining) : share;
      const bucket = totalsByUser.get(userId);
      bucket.earned = earned;
      remaining = roundCurrency(remaining - earned);
    }
  }

  return {
    totalOwed,
    completerCount: completers.length,
    totalsByUser,
  };
}
