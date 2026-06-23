"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useState } from "react";
import { ApiError, getTrips, loginUser, registerUser } from "@/lib/api";
import { clearStoredToken, readStoredToken, storeToken } from "@/lib/session";
import type { Trip } from "@/lib/types";

type AuthMode = "login" | "register";

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

function clipNotes(value: string | null): string {
  if (!value) {
    return "No notes recorded yet.";
  }

  return value.length > 110 ? `${value.slice(0, 107)}...` : value;
}

export default function Home() {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loadingTrips, setLoadingTrips] = useState(false);
  const [tripError, setTripError] = useState<string | null>(null);
  const [trips, setTrips] = useState<Trip[]>([]);

  useEffect(() => {
    setToken(readStoredToken());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || !token) {
      return;
    }

    void loadTrips(token);
  }, [ready, token]);

  async function loadTrips(activeToken: string) {
    setLoadingTrips(true);
    setTripError(null);

    try {
      setTrips(await getTrips(activeToken));
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        handleLogout();
        return;
      }

      setTripError(cause instanceof ApiError ? cause.message : "Could not load trips.");
    } finally {
      setLoadingTrips(false);
    }
  }

  async function handleAuthSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthBusy(true);
    setAuthError(null);

    try {
      const auth = mode === "login"
        ? await loginUser(email.trim(), password)
        : await registerUser(email.trim(), password);

      storeToken(auth.token);
      setToken(auth.token);
      setPassword("");
    } catch (cause) {
      setAuthError(cause instanceof ApiError ? cause.message : "Could not authenticate.");
    } finally {
      setAuthBusy(false);
    }
  }

  function handleLogout() {
    clearStoredToken();
    setToken(null);
    setTrips([]);
    setTripError(null);
  }

  const totalCatches = useMemo(
    () => trips.reduce((count, trip) => count + trip.catches.length, 0),
    [trips],
  );

  const mostRecentTrip = trips[0];

  if (!ready) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-6xl items-center justify-center px-6 py-10 lg:px-10">
        <div className="rounded-full border border-white/60 bg-white/80 px-5 py-3 text-sm font-medium text-slate-700 shadow-[0_20px_45px_rgba(15,23,42,0.12)] backdrop-blur">
          Preparing your logbook...
        </div>
      </main>
    );
  }

  if (!token) {
    return (
      <main className="mx-auto grid min-h-screen w-full max-w-7xl gap-8 px-6 py-8 lg:grid-cols-[minmax(0,1.2fr)_28rem] lg:px-10 lg:py-10">
        <section className="relative overflow-hidden rounded-[2.5rem] border border-white/60 bg-[linear-gradient(145deg,rgba(15,23,42,0.88),rgba(13,148,136,0.78))] p-8 text-white shadow-[0_36px_90px_rgba(15,23,42,0.24)] lg:p-10">
          <div className="absolute -right-16 top-10 h-52 w-52 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute bottom-0 left-0 h-48 w-48 rounded-full bg-amber-200/20 blur-3xl" />
          <div className="relative flex h-full flex-col justify-between gap-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.32em] text-teal-100">Fishing Tracker</p>
              <h1 className="mt-5 max-w-2xl text-5xl font-semibold tracking-tight text-white lg:text-6xl">
                Ship the fishing log first. Grow the platform after.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-8 text-slate-100/90">
                This frontend covers the deployable Phase 1 to 3 slice: authentication, trip CRUD, and catch tracking.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-[1.75rem] border border-white/15 bg-white/10 p-5 backdrop-blur">
                <p className="text-xs uppercase tracking-[0.24em] text-teal-100/80">Phase 1</p>
                <p className="mt-3 text-xl font-semibold">Trip log</p>
                <p className="mt-2 text-sm leading-7 text-slate-100/80">Create, edit, view, and remove trips.</p>
              </div>
              <div className="rounded-[1.75rem] border border-white/15 bg-white/10 p-5 backdrop-blur">
                <p className="text-xs uppercase tracking-[0.24em] text-teal-100/80">Phase 2</p>
                <p className="mt-3 text-xl font-semibold">Auth wall</p>
                <p className="mt-2 text-sm leading-7 text-slate-100/80">JWT-backed login and registration against the API.</p>
              </div>
              <div className="rounded-[1.75rem] border border-white/15 bg-white/10 p-5 backdrop-blur">
                <p className="text-xs uppercase tracking-[0.24em] text-teal-100/80">Phase 3</p>
                <p className="mt-3 text-xl font-semibold">Catch tracking</p>
                <p className="mt-2 text-sm leading-7 text-slate-100/80">Record species, length, and notes directly on the trip.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-[2.5rem] border border-white/60 bg-white/82 p-8 shadow-[0_30px_80px_rgba(15,23,42,0.12)] backdrop-blur lg:p-9">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-teal-700">
            {mode === "login" ? "Welcome back" : "Create account"}
          </p>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950">
            {mode === "login" ? "Open your trip history" : "Start your digital logbook"}
          </h2>
          <p className="mt-4 text-sm leading-7 text-slate-600">
            Use your API-backed account here first. Once this flow is deployed, maps and analytics can land on top of stable data.
          </p>

          <div className="mt-6 inline-flex rounded-full border border-slate-200 bg-slate-100 p-1 text-sm font-semibold text-slate-600">
            <button
              className={`rounded-full px-4 py-2 transition ${mode === "login" ? "bg-white text-slate-950 shadow" : ""}`}
              type="button"
              onClick={() => setMode("login")}
            >
              Login
            </button>
            <button
              className={`rounded-full px-4 py-2 transition ${mode === "register" ? "bg-white text-slate-950 shadow" : ""}`}
              type="button"
              onClick={() => setMode("register")}
            >
              Register
            </button>
          </div>

          <form className="mt-8 grid gap-4" onSubmit={handleAuthSubmit}>
            <label className="grid gap-2 text-sm font-medium text-slate-700">
              Email
              <input
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 outline-none transition focus:border-teal-500"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="angler@example.com"
                required
              />
            </label>

            <label className="grid gap-2 text-sm font-medium text-slate-700">
              Password
              <input
                className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-base text-slate-900 outline-none transition focus:border-teal-500"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Use the password you test with"
                required
              />
            </label>

            {authError ? (
              <div className="rounded-3xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {authError}
              </div>
            ) : null}

            <button
              className="mt-2 inline-flex items-center justify-center rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
              type="submit"
              disabled={authBusy}
            >
              {authBusy ? "Working..." : mode === "login" ? "Login" : "Create account"}
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-6 py-8 lg:px-10 lg:py-10">
      <header className="rounded-[2.5rem] border border-white/60 bg-white/78 p-8 shadow-[0_30px_80px_rgba(15,23,42,0.12)] backdrop-blur lg:p-10">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-teal-700">Dashboard</p>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-950 lg:text-5xl">Your fishing trips</h1>
            <p className="mt-4 max-w-2xl text-sm leading-8 text-slate-600">
              This is the deployable Phase 3 surface: your own trips, your own catches, and a clean API-backed workflow.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              className="inline-flex items-center rounded-full bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              href="/trips/new"
            >
              New Trip
            </Link>
            <button
              className="inline-flex items-center rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-900 hover:text-slate-950"
              type="button"
              onClick={() => void loadTrips(token)}
            >
              Refresh
            </button>
            <button
              className="inline-flex items-center rounded-full border border-rose-200 px-5 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
              type="button"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-[2rem] border border-white/60 bg-white/82 p-6 shadow-[0_20px_45px_rgba(15,23,42,0.1)] backdrop-blur">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-teal-700">Trips logged</p>
          <p className="mt-4 text-4xl font-semibold tracking-tight text-slate-950">{trips.length}</p>
        </div>
        <div className="rounded-[2rem] border border-white/60 bg-white/82 p-6 shadow-[0_20px_45px_rgba(15,23,42,0.1)] backdrop-blur">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-teal-700">Catches recorded</p>
          <p className="mt-4 text-4xl font-semibold tracking-tight text-slate-950">{totalCatches}</p>
        </div>
        <div className="rounded-[2rem] border border-white/60 bg-white/82 p-6 shadow-[0_20px_45px_rgba(15,23,42,0.1)] backdrop-blur">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-teal-700">Latest trip</p>
          <p className="mt-4 text-xl font-semibold tracking-tight text-slate-950">
            {mostRecentTrip ? formatDate(mostRecentTrip.tripDateUtc) : "No trips yet"}
          </p>
        </div>
      </section>

      {tripError ? (
        <div className="rounded-3xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-700">{tripError}</div>
      ) : null}

      <section className="grid gap-4">
        {loadingTrips ? (
          <div className="rounded-[2rem] border border-white/60 bg-white/82 px-6 py-12 text-center text-sm text-slate-600 shadow-[0_20px_45px_rgba(15,23,42,0.1)] backdrop-blur">
            Loading trips...
          </div>
        ) : trips.length === 0 ? (
          <div className="rounded-[2rem] border border-dashed border-slate-300 bg-white/75 px-6 py-12 text-center shadow-[0_20px_45px_rgba(15,23,42,0.08)] backdrop-blur">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-950">No trips yet</h2>
            <p className="mt-3 text-sm leading-7 text-slate-600">Create the first trip and start recording catches.</p>
            <Link
              className="mt-6 inline-flex items-center rounded-full bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-500"
              href="/trips/new"
            >
              Log the first trip
            </Link>
          </div>
        ) : (
          trips.map((trip) => (
            <Link
              className="rounded-[2rem] border border-white/60 bg-white/82 p-6 shadow-[0_20px_45px_rgba(15,23,42,0.1)] transition hover:-translate-y-0.5 hover:shadow-[0_28px_55px_rgba(15,23,42,0.14)] backdrop-blur"
              href={`/trips/${trip.id}`}
              key={trip.id}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-teal-700">{formatDate(trip.tripDateUtc)}</p>
                  <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">{trip.locationName}</h2>
                </div>
                <div className="rounded-full bg-slate-950 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white">
                  {trip.catches.length} catch{trip.catches.length === 1 ? "" : "es"}
                </div>
              </div>
              <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600">{clipNotes(trip.notes)}</p>
            </Link>
          ))
        )}
      </section>
    </main>
  );
}
