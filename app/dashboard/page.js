import Link from "next/link";
import { requireSessionUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { Circle } from "@/lib/models/Circle";
import { Membership } from "@/lib/models/Membership";
import { formatCurrency } from "@/lib/circle-math";
import { ensureCircleCodes } from "@/lib/circles";
import { getCircleStats } from "@/lib/stats";
import { daysIntoChallenge } from "@/lib/date";
import { LogoutButton } from "@/app/components/LogoutButton";
import { InvitePopover } from "@/app/components/InvitePopover";
import { JoinByCodePopover } from "@/app/components/JoinByCodePopover";

export const metadata = {
  title: "Dashboard | Pushup Circles",
};

export default async function DashboardPage({ searchParams }) {
  const query = await searchParams;
  const autoOpenJoin = query?.join === "1";
  const user = await requireSessionUser();
  await connectToDatabase();

  const memberships = await Membership.find({ userId: user._id }).lean();
  const circleIds = memberships.map((item) => item.circleId);

  const circlesRaw = await Circle.find({ _id: { $in: circleIds } }).sort({
    createdAt: -1,
  });
  const circles = await ensureCircleCodes(circlesRaw);

  const cards = await Promise.all(
    circles.map(async (circle) => {
      const stats = await getCircleStats(circle);
      const me = stats.members.find(
        (member) => member.userId === String(user._id),
      );

      return {
        slug: circle.slug,
        circleCode: circle.circleCode || "GENERATING...",
        name: circle.name,
        day: Math.min(
          circle.durationDays,
          Math.max(1, daysIntoChallenge(circle.startDate)),
        ),
        totalPushups: me?.totalPushups || 0,
        owed: me?.totalOwed || 0,
        currencyCode: circle.currencyCode,
        inviteUrl: `${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/c/${circle.slug}?t=${circle.joinToken}`,
      };
    }),
  );

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black">
            Welcome back, {user.displayName}
          </h1>
          <p className="text-black/70">
            Track your circles, progress, and shame jar balance.
          </p>
        </div>
        <LogoutButton />
      </div>

      <div className="mb-6 flex gap-3">
        <Link
          href="/circles/new"
          className="ink-btn rounded-xl px-4 py-2 font-semibold"
        >
          Create another circle
        </Link>
        <JoinByCodePopover
          signedIn
          buttonLabel="Join a circle"
          autoOpen={autoOpenJoin}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {cards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-black/30 p-6 text-black/70">
            You are not in any circles yet.
          </div>
        ) : (
          cards.map((item) => (
            <div
              key={item.slug}
              className="rounded-2xl border border-black/10 bg-white p-5 transition hover:-translate-y-0.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold">{item.name}</h2>
                  <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-black/55">
                    {item.circleCode}
                  </p>
                </div>
                <InvitePopover
                  circleName={item.name}
                  circleCode={item.circleCode}
                  inviteUrl={item.inviteUrl}
                />
              </div>
              <p className="mt-2 text-sm text-black/70">Day {item.day}</p>
              <p className="mt-4 text-sm">Total pushups: {item.totalPushups}</p>
              <p className="text-sm">
                Rep debt: {formatCurrency(item.owed, item.currencyCode)}
              </p>
              <Link
                href={`/circles/${item.slug}`}
                className="ink-btn mt-3 rounded-lg px-3 py-1.5 text-sm font-medium"
              >
                Open circle
              </Link>
            </div>
          ))
        )}
      </div>
    </main>
  );
}
