"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

export function CreateCircleForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "March Pushup Pain",
    startDate: new Date().toISOString().slice(0, 10),
    durationDays: 30,
    goalPeriod: "daily",
    periodTarget: 100,
    dailyTarget: 100,
    penaltyPerMiss: 0.1,
    currencyCode: "HKD",
  });

  async function onSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const loadingToastId = toast.loading("Creating circle...");

    try {
      const response = await fetch("/api/circles", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error || "Unable to create circle.");
        toast.error(payload.error || "Unable to create circle.", {
          id: loadingToastId,
        });
        return;
      }

      toast.success("Circle created.", { id: loadingToastId });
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
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-2xl border border-black/10 bg-white p-5"
    >
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Circle name</span>
        <input
          required
          value={form.name}
          onChange={(event) =>
            setForm((prev) => ({ ...prev, name: event.target.value }))
          }
          className="w-full rounded-lg border border-black/20 px-3 py-2"
        />
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-medium">Start date</span>
        <input
          required
          type="date"
          value={form.startDate}
          onChange={(event) =>
            setForm((prev) => ({ ...prev, startDate: event.target.value }))
          }
          className="w-full rounded-lg border border-black/20 px-3 py-2"
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Duration days</span>
          <input
            type="number"
            min={1}
            max={365}
            value={form.durationDays}
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                durationDays: Number(event.target.value),
              }))
            }
            className="w-full rounded-lg border border-black/20 px-3 py-2"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-medium">Goal period</span>
          <select
            value={form.goalPeriod}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, goalPeriod: event.target.value }))
            }
            className="w-full rounded-lg border border-black/20 px-3 py-2"
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">
            {form.goalPeriod[0].toUpperCase() + form.goalPeriod.slice(1)} target
          </span>
          <input
            type="number"
            min={1}
            max={10000}
            value={form.periodTarget}
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                periodTarget: Number(event.target.value),
                dailyTarget: Number(event.target.value),
              }))
            }
            className="w-full rounded-lg border border-black/20 px-3 py-2"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm font-medium">
            Penalty per miss
          </span>
          <input
            type="number"
            min={0.01}
            step={0.01}
            max={100}
            value={form.penaltyPerMiss}
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                penaltyPerMiss: Number(event.target.value),
              }))
            }
            className="w-full rounded-lg border border-black/20 px-3 py-2"
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-sm font-medium">Currency code</span>
        <input
          required
          value={form.currencyCode}
          minLength={3}
          maxLength={3}
          onChange={(event) =>
            setForm((prev) => ({
              ...prev,
              currencyCode: event.target.value.toUpperCase(),
            }))
          }
          className="w-full rounded-lg border border-black/20 px-3 py-2 uppercase"
          placeholder="HKD"
        />
      </label>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <button
        type="submit"
        disabled={busy}
        className="ink-btn rounded-xl px-4 py-2 font-semibold disabled:opacity-60"
      >
        {busy ? "Creating..." : "Create circle"}
      </button>
    </form>
  );
}
