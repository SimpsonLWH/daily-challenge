import { notFound } from "next/navigation";
import { requireSessionUser } from "@/lib/auth";
import { getCircleBySlug, isMember } from "@/lib/circles";
import { DailyEntry } from "@/lib/models/DailyEntry";
import { Evidence } from "@/lib/models/Evidence";
import { EvidenceForm } from "@/app/components/EvidenceForm";

export default async function EvidencePage({ params }) {
  const user = await requireSessionUser();
  const { slug } = await params;

  const circle = await getCircleBySlug(slug);
  if (!circle) {
    notFound();
  }

  const member = await isMember({ circleId: circle._id, userId: user._id });
  if (!member) {
    notFound();
  }

  const entries = await DailyEntry.find({
    circleId: circle._id,
    userId: user._id,
  })
    .sort({ date: -1 })
    .limit(7)
    .lean();

  const entryIds = entries.map((item) => item._id);
  const evidence = await Evidence.find({
    dailyEntryId: { $in: entryIds },
  }).lean();

  const evidenceByEntry = new Map();
  for (const item of evidence) {
    const key = String(item.dailyEntryId);
    const arr = evidenceByEntry.get(key) || [];
    arr.push(item);
    evidenceByEntry.set(key, arr);
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10">
      <h1 className="mb-2 text-3xl font-black">Evidence for {circle.name}</h1>
      <p className="mb-6 text-black/70">
        Attach links or screenshots for your last seven logs.
      </p>

      <section className="mb-6 rounded-2xl border border-dashed border-black/30 bg-white p-5">
        <h2 className="text-xl font-bold">Camera tracker (skeleton)</h2>
        <p className="mt-2 text-sm text-black/70">
          This area is ready for MoveNet / BlazePose integration. For now it
          provides the future interaction surface and status placeholders.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-[1.2fr_1fr]">
          <div className="aspect-video rounded-xl border border-black/15 bg-black/5 p-4">
            <p className="text-sm font-medium">Camera preview surface</p>
            <p className="mt-2 text-xs text-black/60">
              Future: webcam stream + pose overlay + rep counter.
            </p>
          </div>
          <div className="space-y-2 rounded-xl border border-black/10 bg-[#f9fafb] p-4 text-sm">
            <p>
              <span className="font-medium">Status:</span> Idle
            </p>
            <p>
              <span className="font-medium">Model:</span> Not loaded
            </p>
            <p>
              <span className="font-medium">Detected reps:</span> 0
            </p>
            <div className="pt-2">
              <button
                type="button"
                disabled
                className="mr-2 rounded-lg border border-black/20 px-3 py-1.5 text-sm opacity-60"
              >
                Start camera
              </button>
              <button
                type="button"
                disabled
                className="rounded-lg border border-black/20 px-3 py-1.5 text-sm opacity-60"
              >
                Stop
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="space-y-4">
        {entries.map((entry) => (
          <section
            key={String(entry._id)}
            className="rounded-2xl border border-black/10 bg-[#f9fafb] p-4"
          >
            <h2 className="font-bold">
              {entry.date} • {entry.count} reps
            </h2>
            <EvidenceForm entryId={String(entry._id)} />

            <div className="mt-3 space-y-2">
              {(evidenceByEntry.get(String(entry._id)) || []).map((item) => (
                <a
                  key={String(item._id)}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block truncate rounded-lg border border-black/10 bg-white px-3 py-2 text-sm"
                >
                  {item.type}: {item.url}
                </a>
              ))}
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
