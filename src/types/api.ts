// ── Transport API response types ──
// Based on https://transport.opendata.ch/docs.html

export interface Coordinate {
  type: string; // e.g. "WGS84"
  x: number;    // latitude
  y: number;    // longitude
}

export interface Location {
  id: string | null;
  name: string;
  score: number | null;
  coordinate: Coordinate;
  distance: number | null;
  type?: string; // "station" | "poi" | "address" | "refine"
}

export interface Prognosis {
  platform: string | null;
  departure: string | null;
  arrival: string | null;
  capacity1st: string | null;
  capacity2nd: string | null;
}

export interface Stop {
  station: Location;
  arrival: string | null;
  arrivalTimestamp: number | null;
  departure: string | null;
  departureTimestamp: number | null;
  delay: number | null;
  platform: string | null;
  prognosis: Prognosis | null;
}

export interface Journey {
  name: string;
  category: string;       // "IC", "IR", "S", "Bus", etc.
  categoryCode: number | null;
  number: string;
  operator: string | null;
  to: string;
  passList: Stop[];
  capacity1st: string | null;
  capacity2nd: string | null;
}

export interface Section {
  journey: Journey | null;
  walk: unknown | null;
  departure: Stop;
  arrival: Stop;
}

export interface Service {
  regular: string | null;
  irregular: string | null;
}

export interface Connection {
  from: Stop;
  to: Stop;
  duration: string;         // e.g. "00d00:43:00"
  service: Service | null;
  products: string[];        // e.g. ["IC", "S9"]
  capacity1st: string | null;
  capacity2nd: string | null;
  sections: Section[];
}

// ── Stationboard types ──

export interface StationboardEntry {
  stop: Stop;
  name: string;          // e.g. "IC 1"
  category: string;      // e.g. "IC"
  categoryCode: number | null;
  number: string;        // e.g. "1"
  operator: string | null;
  to: string;            // Final destination
}

export interface StationboardResponse {
  station: Location;
  stationboard: StationboardEntry[];
}

// ── API response wrappers ──

export interface LocationsResponse {
  stations: Location[];
}

export interface ConnectionsResponse {
  connections: Connection[];
}
