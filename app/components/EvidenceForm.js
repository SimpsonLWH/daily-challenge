"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

const TYPES = ["image", "video", "screenshot", "link"];

export function EvidenceForm({ entryId }) {
  const router = useRouter();
  const [type, setType] = useState("link");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const loadingToastId = toast.loading("Attaching evidence...");

    try {
      const response = await fetch(`/api/daily-entries/${entryId}/evidence`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type, url }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error || "Could not save evidence.");
        toast.error(payload.error || "Could not save evidence.", {
          id: loadingToastId,
        });
        return;
      }

      setUrl("");
      toast.success("Evidence attached.", { id: loadingToastId });
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      toast.error("Network error. Please try again.", { id: loadingToastId });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-3 rounded-xl border border-black/10 bg-white p-4"
    >
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-sm">Type</span>
          <select
            value={type}
            onChange={(event) => setType(event.target.value)}
            className="w-full rounded-lg border border-black/20 px-3 py-2"
          >
            {TYPES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1 block text-sm">URL</span>
          <input
            required
            type="url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            className="w-full rounded-lg border border-black/20 px-3 py-2"
            placeholder="https://..."
          />
        </label>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <button
        type="submit"
        disabled={busy}
        className="ink-btn rounded-lg px-3 py-1.5 text-sm font-semibold disabled:opacity-60"
      >
        {busy ? "Saving..." : "Attach evidence"}
      </button>
    </form>
  );
}
