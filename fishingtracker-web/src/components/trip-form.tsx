"use client";

import { type FormEvent, useEffect, useState } from "react";
import type { TripDraft } from "@/lib/types";

type TripFormProps = {
  initialValue: TripDraft;
  submitLabel: string;
  busy?: boolean;
  onSubmit: (draft: TripDraft) => Promise<void>;
};

export function TripForm({ initialValue, submitLabel, busy = false, onSubmit }: TripFormProps) {
  const [draft, setDraft] = useState<TripDraft>(initialValue);

  useEffect(() => {
    setDraft(initialValue);
  }, [initialValue]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSubmit({
      tripDate: draft.tripDate,
      locationName: draft.locationName.trim(),
      notes: draft.notes.trim(),
    });
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit}>
      <label className="grid gap-2 text-sm font-medium text-slate-700">
        Trip date
        <input
          className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 outline-none transition focus:border-teal-500"
          type="date"
          value={draft.tripDate}
          onChange={(event) => setDraft((current) => ({ ...current, tripDate: event.target.value }))}
          required
        />
      </label>

      <label className="grid gap-2 text-sm font-medium text-slate-700">
        Location
        <input
          className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 outline-none transition focus:border-teal-500"
          type="text"
          value={draft.locationName}
          onChange={(event) => setDraft((current) => ({ ...current, locationName: event.target.value }))}
          placeholder="Egmont Key, Pass-A-Grille Jetty"
          required
        />
      </label>

      <label className="grid gap-2 text-sm font-medium text-slate-700">
        Notes
        <textarea
          className="min-h-32 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 outline-none transition focus:border-teal-500"
          value={draft.notes}
          onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))}
          placeholder="Weather, bait, tide, and what made the trip memorable."
        />
      </label>

      <button
        className="inline-flex items-center justify-center rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
        type="submit"
        disabled={busy}
      >
        {busy ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}
