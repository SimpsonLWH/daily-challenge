"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import confetti from "canvas-confetti";

export function DailyEntryControls({
  slug,
  initialCount,
  target,
  goalPeriod,
  date,
  initialNotes,
}) {
  const router = useRouter();
  const [count, setCount] = useState(initialCount);
  const [notes, setNotes] = useState(initialNotes || "");
  const [evidenceType, setEvidenceType] = useState("link");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setBusy(true);
    setError("");
    const loadingToastId = toast.loading("Saving reps...");

    try {
      const response = await fetch(`/api/circles/${slug}/entries`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          date,
          count,
          notes,
          evidenceType,
          evidenceUrl,
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error || "Save failed.");
        toast.error(payload.error || "Save failed.", { id: loadingToastId });
        return;
      }

      if (payload.goalComplete) {
        confetti({
          particleCount: 90,
          spread: 60,
          origin: { y: 0.7 },
        });
        toast.success("Goal hit. Keep the streak alive.", {
          id: loadingToastId,
        });
      } else {
        toast.success("Daily reps saved.", { id: loadingToastId });
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      toast.error("Network error. Please try again.", { id: loadingToastId });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-black/10 bg-white p-5">
      <h3 className="text-lg font-bold">Today</h3>
      <p className="text-sm text-black/70">
        {goalPeriod[0].toUpperCase() + goalPeriod.slice(1)} goal pace today:{" "}
        {target} reps
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setCount((value) => Math.max(0, value + 5))}
          className="rounded-lg border border-black/20 px-3 py-1"
        >
          +5
        </button>
        <button
          type="button"
          onClick={() => setCount((value) => Math.max(0, value + 10))}
          className="rounded-lg border border-black/20 px-3 py-1"
        >
          +10
        </button>
        <input
          type="number"
          min={0}
          value={count}
          onChange={(event) => setCount(Number(event.target.value))}
          className="w-24 rounded-lg border border-black/20 px-3 py-1"
        />
      </div>

      <label className="block">
        <span className="mb-1 block text-sm font-medium">Notes (optional)</span>
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          className="w-full rounded-lg border border-black/20 px-3 py-2"
          rows={3}
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Evidence type</span>
          <select
            value={evidenceType}
            onChange={(event) => setEvidenceType(event.target.value)}
            className="w-full rounded-lg border border-black/20 px-3 py-2"
          >
            <option value="link">Link</option>
            <option value="image">Image</option>
            <option value="video">Video</option>
            <option value="screenshot">Screenshot</option>
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-medium">Evidence URL</span>
          <input
            required
            type="url"
            value={evidenceUrl}
            onChange={(event) => setEvidenceUrl(event.target.value)}
            className="w-full rounded-lg border border-black/20 px-3 py-2"
            placeholder="https://..."
          />
        </label>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <button
        type="button"
        onClick={save}
        disabled={busy}
        className="ink-btn rounded-xl px-4 py-2 font-semibold disabled:opacity-60"
      >
        {busy ? "Saving..." : "Save reps"}
      </button>
    </div>
  );
}
