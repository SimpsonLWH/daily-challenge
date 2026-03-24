"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

export function JoinCircleCard({ slug, joinToken, isMember, signedIn }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function join() {
    setBusy(true);
    setError("");
    const loadingToastId = toast.loading("Joining circle...");

    try {
      const response = await fetch(`/api/circles/${slug}/join`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ joinToken }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error || "Unable to join.");
        toast.error(payload.error || "Unable to join.", { id: loadingToastId });
        return;
      }

      toast.success("You joined the circle.", { id: loadingToastId });
      router.push(`/circles/${slug}`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      toast.error("Network error. Please try again.", { id: loadingToastId });
    } finally {
      setBusy(false);
    }
  }

  if (!signedIn) {
    return (
      <p className="rounded-xl border border-black/10 bg-white p-4">
        Sign in first, then come back to join this challenge.
      </p>
    );
  }

  if (isMember) {
    return (
      <button
        type="button"
        onClick={() => router.push(`/circles/${slug}`)}
        className="ink-btn rounded-xl px-4 py-2 font-semibold"
      >
        Open circle
      </button>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-black/10 bg-white p-4">
      <button
        type="button"
        onClick={join}
        disabled={busy}
        className="ink-btn rounded-xl px-4 py-2 font-semibold disabled:opacity-60"
      >
        {busy ? "Joining..." : "Join this circle"}
      </button>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
