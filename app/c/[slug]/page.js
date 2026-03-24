import Link from "next/link";
import { getCircleBySlug, isMember } from "@/lib/circles";
import { getSessionUser } from "@/lib/auth";
import { formatCurrency, getDailyTargetForCircle } from "@/lib/circle-math";
import { JoinCircleCard } from "@/app/components/JoinCircleCard";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const circle = await getCircleBySlug(slug);

  const title = circle
    ? `Join ${circle.name} pushup circle`
    : "Join pushup circle";
  const description = circle
    ? `${circle.durationDays} days, ${circle.periodTarget} reps per ${circle.goalPeriod}. Miss a rep, pay ${formatCurrency(circle.penaltyPerMiss, circle.currencyCode)}.`
    : "Join a pushup challenge circle.";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
    },
  };
}

export default async function JoinPage({ params, searchParams }) {
  const { slug } = await params;
  const query = await searchParams;
  const joinToken = query.t;

  const circle = await getCircleBySlug(slug);
  if (!circle) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <h1 className="text-2xl font-bold">Circle not found</h1>
      </main>
    );
  }

  const user = await getSessionUser();
  const member = user
    ? await isMember({ circleId: circle._id, userId: user._id })
    : false;

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="mb-2 text-3xl font-black">{circle.name}</h1>
      <p className="mb-6 text-black/70">
        {circle.durationDays} days • {circle.periodTarget} reps/
        {circle.goalPeriod} • pace target {getDailyTargetForCircle(circle)} per
        day • {formatCurrency(circle.penaltyPerMiss, circle.currencyCode)} per
        missed rep
      </p>

      {!user ? (
        <Link
          href={`/auth?redirect=${encodeURIComponent(`/c/${slug}?t=${joinToken || ""}`)}`}
          className="rounded-xl bg-[var(--ink)] px-4 py-2 font-semibold text-white"
        >
          Sign in to join
        </Link>
      ) : (
        <JoinCircleCard
          slug={slug}
          joinToken={String(joinToken || "")}
          isMember={member}
          signedIn={Boolean(user)}
        />
      )}
    </main>
  );
}
