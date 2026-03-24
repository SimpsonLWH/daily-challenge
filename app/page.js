import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { JoinByCodePopover } from "@/app/components/JoinByCodePopover";

export default async function Home() {
  const user = await getSessionUser();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-6 py-10">
      <section className="rounded-3xl border border-black/10 bg-white/80 p-8 shadow-[0_20px_50px_rgba(0,0,0,0.06)] md:p-12">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-black/60">
          Challenge Circles
        </p>
        <h1 className="mt-3 max-w-3xl text-5xl font-black leading-tight md:text-6xl">
          Build social challenges for any habit.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-black/75">
          Use pushups as one example, or run circles for running distance, study
          hours, meditation streaks, or daily steps. Set target periods, track
          progress, and keep accountability visible.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href={user ? "/dashboard" : "/auth"}
            className="ink-btn rounded-xl px-5 py-2.5 font-semibold"
          >
            {user ? "Open dashboard" : "Start a circle"}
          </Link>
          <JoinByCodePopover
            signedIn={Boolean(user)}
            buttonLabel="Join a circle"
            authRedirect="/dashboard?join=1"
          />
        </div>

        <div className="mt-10 grid gap-3 md:grid-cols-4">
          <div className="rounded-2xl border border-black/10 bg-[#fff6dd] p-4">
            <p className="font-mono text-xs uppercase text-black/50">
              Example: Pushups
            </p>
            <p className="mt-1 text-2xl font-black">100/day</p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-[#eafaf1] p-4">
            <p className="font-mono text-xs uppercase text-black/50">
              Example: Running
            </p>
            <p className="mt-1 text-2xl font-black">5km/week</p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-[#e7f2ff] p-4">
            <p className="font-mono text-xs uppercase text-black/50">
              Example: Deep Work
            </p>
            <p className="mt-1 text-2xl font-black">20h/month</p>
          </div>
        </div>
      </section>
    </main>
  );
}
