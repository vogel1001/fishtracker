"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { TripForm } from "@/components/trip-form";
import { ApiError, createTrip } from "@/lib/api";
import { readStoredToken } from "@/lib/session";
import type { TripDraft } from "@/lib/types";

const initialDraft: TripDraft = {
  tripDate: new Date().toISOString().slice(0, 10),
  locationName: "",
  notes: "",
};

export default function NewTripPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const storedToken = readStoredToken();

    if (!storedToken) {
      router.replace("/");
      return;
    }

    setToken(storedToken);
  }, [router]);

  async function handleSubmit(draft: TripDraft) {
    if (!token) {
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const trip = await createTrip(token, draft);
      router.push(`/trips/${trip.id}`);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Could not create trip.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-6 py-10 lg:px-10">
      <header className="flex flex-col gap-4 rounded-[2rem] border border-white/60 bg-white/75 p-8 shadow-[0_28px_80px_rgba(15,23,42,0.12)] backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-teal-700">Trip builder</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">Log a new trip</h1>
          </div>
          <Link
            className="inline-flex items-center rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-900 hover:text-slate-950"
            href="/"
          >
            Back to dashboard
          </Link>
        </div>
        <p className="max-w-2xl text-sm leading-7 text-slate-600">
          Start with the basics: date, location, and a few notes. You can add catches as soon as the trip is saved.
        </p>
      </header>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_20rem]">
        <div className="rounded-[2rem] border border-white/60 bg-white/82 p-8 shadow-[0_24px_60px_rgba(15,23,42,0.12)] backdrop-blur">
          {error ? (
            <div className="mb-5 rounded-3xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          ) : null}
          <TripForm initialValue={initialDraft} submitLabel="Save trip" busy={busy} onSubmit={handleSubmit} />
        </div>

        <aside className="rounded-[2rem] border border-slate-200/70 bg-slate-950 p-8 text-slate-100 shadow-[0_24px_60px_rgba(15,23,42,0.2)]">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-teal-300">Phase 1</p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">MVP fields only</h2>
          <ul className="mt-6 grid gap-3 text-sm leading-7 text-slate-300">
            <li>Date, location, and notes keep the trip log lightweight.</li>
            <li>Catches can be added immediately after saving.</li>
            <li>This keeps the MVP shippable before maps, photos, or analytics.</li>
          </ul>
        </aside>
      </section>
    </main>
  );
}
