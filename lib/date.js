import { format } from "date-fns";

export function toDateKey(date = new Date()) {
  return format(date, "yyyy-MM-dd");
}

export function daysIntoChallenge(startDate, now = new Date()) {
  const start = new Date(startDate);
  const startMidnight = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate(),
  );
  const nowMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const diffMs = nowMidnight - startMidnight;
  return Math.floor(diffMs / (24 * 60 * 60 * 1000)) + 1;
}
