"use client";

import { type FormEvent, useEffect, useState } from "react";
import type { CatchDraft } from "@/lib/types";

type CatchFormProps = {
  initialValue?: CatchDraft;
  submitLabel: string;
  busy?: boolean;
  onSubmit: (draft: CatchDraft) => Promise<void>;
};

const emptyDraft: CatchDraft = {
  species: "",
  length: "",
  notes: "",
};

export function CatchForm({ initialValue = emptyDraft, submitLabel, busy = false, onSubmit }: CatchFormProps) {
  const [draft, setDraft] = useState<CatchDraft>(initialValue);

  useEffect(() => {
    setDraft(initialValue);
  }, [initialValue]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSubmit({
      species: draft.species.trim(),
      length: draft.length,
      notes: draft.notes.trim(),
    });
    if (initialValue === emptyDraft) {
      setDraft(emptyDraft);
    }
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit}>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <label className="grid gap-2 text-sm font-medium text-slate-700">
          Species
          <input
            className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 outline-none transition focus:border-teal-500"
            type="text"
            value={draft.species}
            onChange={(event) => setDraft((current) => ({ ...current, species: event.target.value }))}
            placeholder="Snook, Redfish, Flounder"
            required
          />
        </label>

        <label className="grid gap-2 text-sm font-medium text-slate-700">
          Length
          <input
            className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 outline-none transition focus:border-teal-500"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.1"
            value={draft.length}
            onChange={(event) => setDraft((current) => ({ ...current, length: event.target.value }))}
            placeholder="24.5"
          />
        </label>
      </div>

      <label className="grid gap-2 text-sm font-medium text-slate-700">
        Notes
        <textarea
          className="min-h-28 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 outline-none transition focus:border-teal-500"
          value={draft.notes}
          onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))}
          placeholder="Lure, structure, retrieve, or tide notes."
        />
      </label>

      <button
        className="inline-flex items-center justify-center rounded-full bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-500 disabled:cursor-not-allowed disabled:bg-teal-300"
        type="submit"
        disabled={busy}
      >
        {busy ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}
