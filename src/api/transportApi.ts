import type { LocationsResponse, ConnectionsResponse, StationboardResponse } from '../types/api';

const BASE_URL = 'https://transport.opendata.ch/v1';

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }
  return response.json() as Promise<T>;
}

/**
 * Search for stations by text query.
 * Returns matching station locations with coordinates.
 */
export async function searchStations(query: string): Promise<LocationsResponse> {
  const params = new URLSearchParams({
    query,
    type: 'station',
  });
  return fetchJson<LocationsResponse>(`${BASE_URL}/locations?${params}`);
}

export interface ConnectionSearchParams {
  from: string;       // station name or id
  to: string;         // station name or id
  date?: string;      // YYYY-MM-DD
  time?: string;      // HH:mm
  limit?: number;
  page?: number;      // 0-3 pagination
}

/**
 * Search for connections between two stations.
 */
export async function searchConnections(
  params: ConnectionSearchParams
): Promise<ConnectionsResponse> {
  const searchParams = new URLSearchParams({
    from: params.from,
    to: params.to,
  });

  if (params.date) searchParams.set('date', params.date);
  if (params.time) searchParams.set('time', params.time);
  if (params.limit) searchParams.set('limit', String(params.limit));
  if (params.page !== undefined) searchParams.set('page', String(params.page));

  return fetchJson<ConnectionsResponse>(
    `${BASE_URL}/connections?${searchParams}`
  );
}

/**
 * Fetch the live departure board for a station.
 * @param datetime - optional "YYYY-MM-DD HH:mm" to fetch departures from a specific time
 */
export async function fetchStationboard(
  stationId: string,
  limit: number = 15,
  datetime?: string
): Promise<StationboardResponse> {
  const params = new URLSearchParams({
    id: stationId,
    limit: String(limit),
  });
  if (datetime) params.set('datetime', datetime);
  return fetchJson<StationboardResponse>(
    `${BASE_URL}/stationboard?${params}`
  );
}
