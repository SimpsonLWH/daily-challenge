"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import confetti from "canvas-confetti";
import { PoseCounter } from "@/app/components/PoseCounter";

export function DailyEntryControls({
  slug,
  initialCount,
  target,
  goalPeriod,
  date,
  initialNotes,
}) {
  const router = useRouter();
  const [todayTotal, setTodayTotal] = useState(initialCount);
  const [sessionCount, setSessionCount] = useState(0);
  const [notes, setNotes] = useState(initialNotes || "");
  const [evidenceType, setEvidenceType] = useState("pose_counter");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [cameraUnavailableReason, setCameraUnavailableReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(override = null) {
    const countToSave = Math.max(0, Number(override?.count ?? sessionCount));
    const payloadBody = {
      date,
      count: countToSave,
      notes,
      evidenceType: override?.evidenceType ?? evidenceType,
      evidenceUrl: override?.evidenceUrl ?? evidenceUrl,
    };

    setBusy(true);
    setError("");
    const loadingToastId = toast.loading("Saving reps...");

    try {
      const response = await fetch(`/api/circles/${slug}/entries`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payloadBody),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error || "Save failed.");
        toast.error(payload.error || "Save failed.", { id: loadingToastId });
        return null;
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
      setTodayTotal(payload.count || 0);
      setSessionCount(0);
      router.refresh();
      return payload;
    } catch {
      setError("Network error. Please try again.");
      toast.error("Network error. Please try again.", { id: loadingToastId });
      return null;
    } finally {
      setBusy(false);
    }
  }

  const isManualFallback = Boolean(cameraUnavailableReason);

  async function submitFromCamera(result) {
    const payload = await save(result);
    return Boolean(payload);
  }

  return (
    <div className="space-y-3 rounded-2xl border border-black/10 bg-white p-5">
      <h3 className="text-lg font-bold">Today</h3>
      <p className="text-sm text-black/70">
        {goalPeriod[0].toUpperCase() + goalPeriod.slice(1)} goal pace today:{" "}
        {target} reps
      </p>
      <p className="text-sm font-semibold text-black/75">
        Today logged: {todayTotal} reps
      </p>

      {!isManualFallback ? (
        <PoseCounter
          target={target}
          disabled={busy}
          onSubmit={submitFromCamera}
          onFallback={(reason) => {
            setCameraUnavailableReason(reason || "Camera mode unavailable.");
            setEvidenceType("link");
          }}
        />
      ) : null}

      {isManualFallback ? (
        <div className="space-y-3 rounded-xl border border-black/10 bg-[#fff8ef] p-4">
          <p className="text-sm text-black/70">
            Camera tracking is unavailable on this device/browser. Manual
            fallback enabled.
          </p>
          <p className="text-xs text-black/60">{cameraUnavailableReason}</p>

          <div className="flex items-center gap-2">
            <input
              type="number"
              min={0}
              value={sessionCount}
              onChange={(event) => setSessionCount(Number(event.target.value))}
              className="w-24 rounded-lg border border-black/20 px-3 py-1"
            />
            <span className="text-sm text-black/60">session reps</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-sm font-medium">
                Evidence type
              </span>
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
              <span className="mb-1 block text-sm font-medium">
                Evidence URL
              </span>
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

          <button
            type="button"
            onClick={() => save()}
            disabled={busy}
            className="ink-btn rounded-xl px-4 py-2 font-semibold disabled:opacity-60"
          >
            {busy ? "Saving..." : "Save reps"}
          </button>
        </div>
      ) : null}

      <label className="block">
        <span className="mb-1 block text-sm font-medium">Notes (optional)</span>
        <textarea
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          className="w-full rounded-lg border border-black/20 px-3 py-2"
          rows={3}
        />
      </label>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
