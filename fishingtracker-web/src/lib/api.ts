import type { AuthResponse, CatchDraft, CatchRecord, Trip, TripDraft } from "@/lib/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5130";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function readErrorMessage(response: Response): Promise<string> {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const payload = (await response.json()) as { title?: string; message?: string };
    return payload.message ?? payload.title ?? "Request failed.";
  }

  const text = await response.text();
  return text || "Request failed.";
}

async function request<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");

  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  if (!response.ok) {
    throw new ApiError(await readErrorMessage(response), response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function toApiDate(dateInput: string): string {
  return new Date(`${dateInput}T12:00:00`).toISOString();
}

export function toDateInput(isoDate: string): string {
  return new Date(isoDate).toISOString().slice(0, 10);
}

export async function registerUser(email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function loginUser(email: string, password: string): Promise<AuthResponse> {
  return request<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
}

export async function getTrips(token: string): Promise<Trip[]> {
  return request<Trip[]>("/api/trips", {}, token);
}

export async function getTrip(token: string, tripId: string): Promise<Trip> {
  return request<Trip>(`/api/trips/${tripId}`, {}, token);
}

export async function createTrip(token: string, draft: TripDraft): Promise<Trip> {
  return request<Trip>("/api/trips", {
    method: "POST",
    body: JSON.stringify({
      tripDateUtc: toApiDate(draft.tripDate),
      locationName: draft.locationName,
      notes: draft.notes || null,
    }),
  }, token);
}

export async function updateTrip(token: string, tripId: string, draft: TripDraft): Promise<Trip> {
  return request<Trip>(`/api/trips/${tripId}`, {
    method: "PUT",
    body: JSON.stringify({
      tripDateUtc: toApiDate(draft.tripDate),
      locationName: draft.locationName,
      notes: draft.notes || null,
    }),
  }, token);
}

export async function deleteTrip(token: string, tripId: string): Promise<void> {
  return request<void>(`/api/trips/${tripId}`, {
    method: "DELETE",
  }, token);
}

export async function createCatch(token: string, tripId: string, draft: CatchDraft): Promise<CatchRecord> {
  return request<CatchRecord>(`/api/trips/${tripId}/catches`, {
    method: "POST",
    body: JSON.stringify({
      species: draft.species,
      length: draft.length ? Number(draft.length) : null,
      notes: draft.notes || null,
    }),
  }, token);
}

export async function updateCatch(token: string, tripId: string, catchId: string, draft: CatchDraft): Promise<CatchRecord> {
  return request<CatchRecord>(`/api/trips/${tripId}/catches/${catchId}`, {
    method: "PUT",
    body: JSON.stringify({
      species: draft.species,
      length: draft.length ? Number(draft.length) : null,
      notes: draft.notes || null,
    }),
  }, token);
}

export async function deleteCatch(token: string, tripId: string, catchId: string): Promise<void> {
  return request<void>(`/api/trips/${tripId}/catches/${catchId}`, {
    method: "DELETE",
  }, token);
}
