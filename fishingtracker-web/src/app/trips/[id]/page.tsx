"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CatchForm } from "@/components/catch-form";
import { TripForm } from "@/components/trip-form";
import {
  ApiError,
  createCatch,
  deleteCatch,
  deleteTrip,
  getTrip,
  toDateInput,
  updateCatch,
  updateTrip,
} from "@/lib/api";
import { clearStoredToken, readStoredToken } from "@/lib/session";
import type { CatchDraft, CatchRecord, Trip, TripDraft } from "@/lib/types";

function formatFullDate(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function toTripDraft(trip: Trip): TripDraft {
  return {
    tripDate: toDateInput(trip.tripDateUtc),
    locationName: trip.locationName,
    notes: trip.notes ?? "",
  };
}

function toCatchDraft(catchRecord: CatchRecord): CatchDraft {
  return {
    species: catchRecord.species,
    length: catchRecord.length?.toString() ?? "",
    notes: catchRecord.notes ?? "",
  };
}

export default function TripDetailsPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const tripId = Array.isArray(params.id) ? params.id[0] : params.id;

  const [token, setToken] = useState<string | null>(null);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [savingTrip, setSavingTrip] = useState(false);
  const [addingCatch, setAddingCatch] = useState(false);
  const [editingCatchId, setEditingCatchId] = useState<string | null>(null);
  const [pendingCatchId, setPendingCatchId] = useState<string | null>(null);
  const [deletingTrip, setDeletingTrip] = useState(false);

  useEffect(() => {
    const storedToken = readStoredToken();

    if (!storedToken) {
      router.replace("/");
      return;
    }

    setToken(storedToken);
    void loadTrip(storedToken);
  }, [router, tripId]);

  async function loadTrip(activeToken: string) {
    setLoading(true);
    setError(null);

    try {
      const response = await getTrip(activeToken, tripId);
      setTrip(response);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        clearStoredToken();
        router.replace("/");
        return;
      }

      setError(cause instanceof ApiError ? cause.message : "Could not load the trip.");
    } finally {
      setLoading(false);
    }
  }

  async function handleTripUpdate(draft: TripDraft) {
    if (!token || !trip) {
      return;
    }

    setSavingTrip(true);
    setError(null);
    setNotice(null);

    try {
      const updatedTrip = await updateTrip(token, trip.id, draft);
      setTrip(updatedTrip);
      setNotice("Trip updated.");
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Could not update the trip.");
    } finally {
      setSavingTrip(false);
    }
  }

  async function handleTripDelete() {
    if (!token || !trip || !window.confirm("Delete this trip and all of its catches?")) {
      return;
    }

    setDeletingTrip(true);
    setError(null);

    try {
      await deleteTrip(token, trip.id);
      router.push("/");
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Could not delete the trip.");
      setDeletingTrip(false);
    }
  }

  async function handleCreateCatch(draft: CatchDraft) {
    if (!token || !trip) {
      return;
    }

    setAddingCatch(true);
    setError(null);
    setNotice(null);

    try {
      await createCatch(token, trip.id, draft);
      await loadTrip(token);
      setNotice("Catch added.");
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Could not add the catch.");
    } finally {
      setAddingCatch(false);
    }
  }

  async function handleUpdateCatch(catchId: string, draft: CatchDraft) {
    if (!token || !trip) {
      return;
    }

    setPendingCatchId(catchId);
    setError(null);
    setNotice(null);

    try {
      await updateCatch(token, trip.id, catchId, draft);
      await loadTrip(token);
      setEditingCatchId(null);
      setNotice("Catch updated.");
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Could not update the catch.");
    } finally {
      setPendingCatchId(null);
    }
  }

  async function handleDeleteCatch(catchId: string) {
    if (!token || !trip || !window.confirm("Delete this catch?")) {
      return;
    }

    setPendingCatchId(catchId);
    setError(null);
    setNotice(null);

    try {
      await deleteCatch(token, trip.id, catchId);
      await loadTrip(token);
      setNotice("Catch deleted.");
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Could not delete the catch.");
    } finally {
      setPendingCatchId(null);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-6xl items-center justify-center px-6 py-10 lg:px-10">
        <div className="rounded-full border border-white/60 bg-white/80 px-5 py-3 text-sm font-medium text-slate-700 shadow-[0_20px_45px_rgba(15,23,42,0.12)] backdrop-blur">
          Loading trip...
        </div>
      </main>
    );
  }

  if (!trip) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col gap-6 px-6 py-10 lg:px-10">
        <Link className="text-sm font-semibold text-teal-700" href="/">
          Back to dashboard
        </Link>
        <div className="rounded-[2rem] border border-white/60 bg-white/80 p-8 shadow-[0_24px_60px_rgba(15,23,42,0.12)] backdrop-blur">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Trip unavailable</h1>
          <p className="mt-4 text-sm leading-7 text-slate-600">{error ?? "The trip could not be loaded."}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-8 px-6 py-10 lg:px-10">
      <header className="rounded-[2rem] border border-white/60 bg-white/78 p-8 shadow-[0_28px_80px_rgba(15,23,42,0.12)] backdrop-blur">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-teal-700">Trip details</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">{trip.locationName}</h1>
            <p className="mt-3 text-sm leading-7 text-slate-600">Logged for {formatFullDate(trip.tripDateUtc)}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              className="inline-flex items-center rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-900 hover:text-slate-950"
              href="/"
            >
              Dashboard
            </Link>
            <button
              className="inline-flex items-center rounded-full bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:bg-rose-300"
              type="button"
              onClick={handleTripDelete}
              disabled={deletingTrip}
            >
              {deletingTrip ? "Deleting..." : "Delete trip"}
            </button>
          </div>
        </div>
        {trip.notes ? <p className="mt-6 max-w-3xl text-sm leading-8 text-slate-700">{trip.notes}</p> : null}
      </header>

      {error ? (
        <div className="rounded-3xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">{error}</div>
      ) : null}
      {notice ? (
        <div className="rounded-3xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-700">{notice}</div>
      ) : null}

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,24rem)]">
        <div className="rounded-[2rem] border border-white/60 bg-white/82 p-8 shadow-[0_24px_60px_rgba(15,23,42,0.12)] backdrop-blur">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-teal-700">Update trip</p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">Edit the log entry</h2>
          <div className="mt-6">
            <TripForm initialValue={toTripDraft(trip)} submitLabel="Save changes" busy={savingTrip} onSubmit={handleTripUpdate} />
          </div>
        </div>

        <aside className="rounded-[2rem] border border-slate-200/70 bg-slate-950 p-8 text-slate-100 shadow-[0_24px_60px_rgba(15,23,42,0.2)]">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-teal-300">Catch summary</p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight">{trip.catches.length} recorded</h2>
          <p className="mt-4 text-sm leading-7 text-slate-300">
            Use this screen to keep trip notes and catches together. This is the Phase 3 checkpoint you can deploy.
          </p>
          <div className="mt-6 grid gap-4 text-sm text-slate-200">
            <div className="rounded-3xl border border-white/10 bg-white/5 px-4 py-4">
              <p className="text-xs uppercase tracking-[0.24em] text-teal-300">Created</p>
              <p className="mt-2 font-medium">{formatFullDate(trip.createdDateUtc)}</p>
            </div>
            <div className="rounded-3xl border border-white/10 bg-white/5 px-4 py-4">
              <p className="text-xs uppercase tracking-[0.24em] text-teal-300">Latest species</p>
              <p className="mt-2 font-medium">{trip.catches[0]?.species ?? "No catches yet"}</p>
            </div>
          </div>
        </aside>
      </section>

      <section className="grid gap-6 lg:grid-cols-[minmax(18rem,22rem)_minmax(0,1fr)]">
        <div className="rounded-[2rem] border border-white/60 bg-white/82 p-8 shadow-[0_24px_60px_rgba(15,23,42,0.12)] backdrop-blur">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-teal-700">Add catch</p>
          <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">Record what hit</h2>
          <div className="mt-6">
            <CatchForm submitLabel="Add catch" busy={addingCatch} onSubmit={handleCreateCatch} />
          </div>
        </div>

        <div className="grid gap-4">
          {trip.catches.length === 0 ? (
            <div className="rounded-[2rem] border border-dashed border-slate-300 bg-white/70 px-8 py-12 text-center text-sm text-slate-600 shadow-[0_20px_45px_rgba(15,23,42,0.08)]">
              No catches yet. Add the first one from the panel on the left.
            </div>
          ) : (
            trip.catches.map((catchRecord) => (
              <article
                className="rounded-[2rem] border border-white/60 bg-white/82 p-6 shadow-[0_20px_45px_rgba(15,23,42,0.1)] backdrop-blur"
                key={catchRecord.id}
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.24em] text-teal-700">Catch</p>
                    <h3 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">{catchRecord.species}</h3>
                    <p className="mt-2 text-sm text-slate-600">
                      {catchRecord.length ? `${catchRecord.length} in` : "Length not recorded"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-900 hover:text-slate-950"
                      type="button"
                      onClick={() => setEditingCatchId((current) => (current === catchRecord.id ? null : catchRecord.id))}
                    >
                      {editingCatchId === catchRecord.id ? "Close" : "Edit"}
                    </button>
                    <button
                      className="rounded-full bg-rose-100 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-200 disabled:cursor-not-allowed disabled:opacity-60"
                      type="button"
                      onClick={() => void handleDeleteCatch(catchRecord.id)}
                      disabled={pendingCatchId === catchRecord.id}
                    >
                      {pendingCatchId === catchRecord.id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>

                {catchRecord.notes ? <p className="mt-4 text-sm leading-7 text-slate-700">{catchRecord.notes}</p> : null}

                {editingCatchId === catchRecord.id ? (
                  <div className="mt-6 rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5">
                    <CatchForm
                      initialValue={toCatchDraft(catchRecord)}
                      submitLabel="Save catch"
                      busy={pendingCatchId === catchRecord.id}
                      onSubmit={async (draft) => handleUpdateCatch(catchRecord.id, draft)}
                    />
                  </div>
                ) : null}
              </article>
            ))
          )}
        </div>
      </section>
    </main>
  );
}
