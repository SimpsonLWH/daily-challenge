"use client";

import { AnimatedNumber } from "@/app/components/AnimatedNumber";

function formatDuration(hoursTotal) {
  const safeHours = Math.max(0, Math.floor(hoursTotal));
  const days = Math.floor(safeHours / 24);
  const hours = safeHours % 24;
  return `${days}d ${hours}h`;
}

function formatHoursOnly(hoursTotal) {
  const safeHours = Math.max(0, Number(hoursTotal || 0));
  if (safeHours <= 0) {
    return "0h";
  }
  return `${Math.ceil(safeHours)}h`;
}

export function CircleStatsPanel({
  periodLabel,
  timeLeftHours,
  daysLeft,
  completed,
  total,
  currencyCode,
  todayOwed,
}) {
  const isDaily = periodLabel === "daily";
  return (
    <section className="rounded-2xl border border-black/10 bg-white p-5">
      <h2 className="mb-4 text-xl font-bold">Challenge stats</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-black/10 bg-[#f8f9ff] p-4">
          <p className="text-xs uppercase tracking-wide text-black/60">
            Time left in {periodLabel}
          </p>
          <p className="mt-2 text-2xl font-black">
            {isDaily
              ? formatHoursOnly(timeLeftHours)
              : formatDuration(timeLeftHours)}
          </p>
        </div>

        <div className="rounded-xl border border-black/10 bg-[#fff6dd] p-4">
          <p className="text-xs uppercase tracking-wide text-black/60">
            Days left in challenge
          </p>
          <p className="mt-2 text-2xl font-black">
            <AnimatedNumber value={daysLeft} />
          </p>
        </div>

        <div className="rounded-xl border border-black/10 bg-[#eefcf5] p-4">
          <p className="text-xs uppercase tracking-wide text-black/60">
            Progress this period
          </p>
          <p className="mt-2 text-2xl font-black">
            <AnimatedNumber value={completed} /> /{" "}
            <AnimatedNumber value={total} />
          </p>
        </div>

        <div className="rounded-xl border border-black/10 bg-[#fff1f1] p-4">
          <p className="text-xs uppercase tracking-wide text-black/60">
            Today&apos;s owed total
          </p>
          <p className="mt-2 text-2xl font-black">
            {currencyCode} <AnimatedNumber value={todayOwed} decimals={2} />
          </p>
        </div>
      </div>
    </section>
  );
}
