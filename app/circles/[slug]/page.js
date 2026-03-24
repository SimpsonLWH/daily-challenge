import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireSessionUser } from "@/lib/auth";
import { getCircleBySlug, isMember } from "@/lib/circles";
import { formatCurrency } from "@/lib/circle-math";
import { getCircleNotifications } from "@/lib/notifications";
import { getCircleStats } from "@/lib/stats";
import { DailyEntry } from "@/lib/models/DailyEntry";
import { toDateKey, daysIntoChallenge } from "@/lib/date";
import { DailyEntryControls } from "@/app/components/DailyEntryControls";
import { CircleStatsPanel } from "@/app/components/CircleStatsPanel";
import { InvitePopover } from "@/app/components/InvitePopover";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const circle = await getCircleBySlug(slug);
  return { title: circle ? `${circle.name} | Pushup Circles` : "Circle" };
}

export default async function CirclePage({ params }) {
  const user = await requireSessionUser();
  const { slug } = await params;

  const circle = await getCircleBySlug(slug);
  if (!circle) {
    notFound();
  }

  const member = await isMember({ circleId: circle._id, userId: user._id });
  if (!member) {
    redirect(`/c/${slug}`);
  }

  const today = toDateKey();
  const entry = await DailyEntry.findOne({
    circleId: circle._id,
    userId: user._id,
    date: today,
  }).lean();

  const stats = await getCircleStats(circle);
  const notifications = await getCircleNotifications({
    circleId: circle._id,
    limit: 10,
  });
  const day = Math.min(
    circle.durationDays,
    Math.max(1, daysIntoChallenge(circle.startDate)),
  );
  const daysLeft = Math.max(0, circle.durationDays - day);
  const periodLabel = circle.goalPeriod || "daily";
  const periodDaysLeft = Math.max(
    0,
    stats.periodLengthDays - stats.periodDayIndex,
  );
  const timeLeftHours = periodDaysLeft * 24;
  const inviteUrl = `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/c/${circle.slug}?t=${circle.joinToken}`;
  const circleCode = circle.circleCode || "GENERATING...";
  const liveMissUpdates = stats.today.tallies.filter((item) => item.owed > 0);

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <header className="mb-8">
        <h1 className="text-4xl font-black">{circle.name}</h1>
        <p className="mt-1 font-mono text-xs uppercase tracking-[0.16em] text-black/55">
          Circle code: {circleCode}
        </p>
        <p className="mt-2 text-black/70">
          Day {day} / {circle.durationDays}
        </p>
        <p className="mt-2 text-sm text-black/70">
          {circle.goalPeriod} target: {circle.periodTarget} reps • penalty:{" "}
          {formatCurrency(circle.penaltyPerMiss, circle.currencyCode)} per
          missed rep
        </p>
        <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-black/10">
          <div
            className="h-full rounded-full bg-[#ff6f3c]"
            style={{
              width: `${Math.min(100, (day / circle.durationDays) * 100)}%`,
            }}
          />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <InvitePopover
            circleName={circle.name}
            circleCode={circleCode}
            inviteUrl={inviteUrl}
          />
          <Link
            href="/dashboard"
            className="rounded-lg border border-black/20 px-3 py-1.5 text-sm"
          >
            Back to dashboard
          </Link>
        </div>
      </header>

      <div className="mb-6">
        <CircleStatsPanel
          periodLabel={periodLabel}
          timeLeftHours={timeLeftHours}
          daysLeft={daysLeft}
          completed={stats.periodProgressCount}
          total={stats.periodTargetTotal}
          currencyCode={circle.currencyCode}
          todayOwed={stats.today.totalOwed}
        />
      </div>

      <section className="mb-8 grid gap-5 md:grid-cols-[1.2fr_1fr]">
        <DailyEntryControls
          slug={slug}
          initialCount={entry?.count || 0}
          initialNotes={entry?.notes || ""}
          target={stats.dailyTarget}
          goalPeriod={circle.goalPeriod}
          date={today}
        />

        <div className="rounded-2xl border border-black/10 bg-[#fff6dd] p-5">
          <h3 className="text-lg font-bold">Shame Jar</h3>
          <p className="mt-2 text-3xl font-black">
            {formatCurrency(stats.groupTotalOwed, circle.currencyCode)}
          </p>
          <p className="mt-2 text-sm text-black/70">
            Group total pushups: {stats.groupTotalPushups}
          </p>

          <div className="mt-3 rounded-lg border border-black/10 bg-white p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-black/60">
              Today&apos;s net balance by member
            </p>
            <ul className="mt-2 space-y-1 text-sm">
              {stats.today.tallies.map((item) => (
                <li
                  key={item.userId}
                  className="flex items-center justify-between gap-2"
                >
                  <span>{item.name}</span>
                  <span className="tabular-nums">
                    {formatCurrency(
                      item.earned - item.owed,
                      circle.currencyCode,
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <Link
            href={`/circles/${slug}/evidence`}
            className="mt-4 inline-block rounded-lg border border-black/20 px-3 py-1.5 text-sm"
          >
            Add more evidence
          </Link>
        </div>
      </section>

      <section className="mb-8 rounded-2xl border border-black/10 bg-white p-5">
        <h2 className="mb-3 text-xl font-bold">Circle updates</h2>
        <div className="space-y-2 text-sm">
          {liveMissUpdates.map((item) => (
            <div
              key={`live-miss-${item.userId}`}
              className="rounded-lg border border-[#ffd3d3] bg-[#fff5f5] px-3 py-2"
            >
              <p>
                {item.name} has not completed today&apos;s pace and currently
                owes {formatCurrency(item.owed, circle.currencyCode)}.
              </p>
              <p className="mt-1 text-xs text-black/50">
                Updates immediately when they log.
              </p>
            </div>
          ))}

          {notifications.length === 0 ? (
            <p className="text-black/60">No updates yet.</p>
          ) : (
            notifications.map((item) => (
              <div
                key={String(item._id)}
                className="rounded-lg border border-black/10 bg-[#fafafa] px-3 py-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <p>{item.message}</p>
                  {item.metadata?.notes ? (
                    <p className="max-w-[45%] text-right text-xs text-black/45">
                      “{item.metadata.notes}”
                    </p>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-black/50">
                  {new Date(item.createdAt).toLocaleString()}
                </p>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-black/10 bg-white p-5">
        <h2 className="mb-4 text-xl font-bold">Leaderboard</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-black/10 text-black/60">
                <th className="py-2">Member</th>
                <th className="py-2">Pushups</th>
                <th className="py-2">Missed</th>
                <th className="py-2">Net</th>
              </tr>
            </thead>
            <tbody>
              {stats.members.map((memberItem) => (
                <tr
                  key={memberItem.userId}
                  className="border-b border-black/5 last:border-b-0"
                >
                  <td className="py-2 font-medium">{memberItem.name}</td>
                  <td className="py-2">{memberItem.totalPushups}</td>
                  <td className="py-2">{memberItem.totalMissed}</td>
                  <td className="py-2">
                    {formatCurrency(memberItem.netBalance, circle.currencyCode)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
