"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

export function JoinByCodePopover({
  signedIn,
  buttonLabel = "Join a circle",
  authRedirect = "/dashboard?join=1",
  autoOpen = false,
}) {
  const router = useRouter();
  const [open, setOpen] = useState(autoOpen);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onJoin(event) {
    event.preventDefault();
    if (!signedIn) {
      return;
    }

    setBusy(true);
    setError("");
    const loadingToastId = toast.loading("Joining circle...");

    try {
      const response = await fetch("/api/circles/join-by-code", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code: code.trim().toUpperCase() }),
      });
      const payload = await response.json();

      if (!response.ok) {
        setError(payload.error || "Unable to join circle.");
        toast.error(payload.error || "Unable to join circle.", {
          id: loadingToastId,
        });
        return;
      }

      toast.success("Joined circle.", { id: loadingToastId });
      setOpen(false);
      router.push(`/circles/${payload.slug}`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      toast.error("Network error. Please try again.", { id: loadingToastId });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="rounded-xl border border-black/20 bg-white px-5 py-2.5 font-semibold"
      >
        {buttonLabel}
      </button>

      {open ? (
        <div className="absolute left-0 z-20 mt-2 w-80 rounded-2xl border border-black/15 bg-white p-4 shadow-xl">
          <p className="text-sm font-semibold">Join with circle code</p>
          <p className="mt-1 text-xs text-black/60">
            Enter the code shown at the top of a circle dashboard.
          </p>

          {!signedIn ? (
            <div className="mt-3 rounded-xl border border-black/10 bg-[#f9fafb] p-3 text-sm">
              <p className="text-black/70">
                Sign in or create an account first.
              </p>
              <Link
                href={`/auth?redirect=${encodeURIComponent(authRedirect)}`}
                className="ink-btn mt-3 rounded-lg px-3 py-1.5 text-sm font-medium"
              >
                Continue to sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={onJoin} className="mt-3 space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-black/60">
                  Circle code
                </span>
                <input
                  required
                  value={code}
                  onChange={(event) =>
                    setCode(event.target.value.toUpperCase())
                  }
                  className="w-full rounded-lg border border-black/20 px-3 py-2 font-mono uppercase"
                  placeholder="ABCD-12EF34"
                />
              </label>

              {error ? <p className="text-sm text-red-600">{error}</p> : null}

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className="ink-btn rounded-lg px-3 py-1.5 text-sm font-medium disabled:opacity-60"
                >
                  {busy ? "Joining..." : "Join circle"}
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-black/20 px-3 py-1.5 text-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      ) : null}
    </div>
  );
}
