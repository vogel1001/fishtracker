export type AuthResponse = {
  token: string;
  expiresAtUtc: string;
};

export type CatchRecord = {
  id: string;
  species: string;
  length: number | null;
  notes: string | null;
  createdDateUtc: string;
};

export type Trip = {
  id: string;
  tripDateUtc: string;
  locationName: string;
  notes: string | null;
  createdDateUtc: string;
  catches: CatchRecord[];
};

export type TripDraft = {
  tripDate: string;
  locationName: string;
  notes: string;
};

export type CatchDraft = {
  species: string;
  length: string;
  notes: string;
};
