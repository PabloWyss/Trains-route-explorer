import type { Connection, Coordinate, Stop } from '../types/api';
import type { LatLngTuple } from 'leaflet';

/**
 * Convert a transport API coordinate to a Leaflet LatLngTuple.
 * The API returns x = latitude, y = longitude.
 */
export function toLatLng(coord: Coordinate | undefined | null): LatLngTuple | null {
  if (!coord || !coord.x || !coord.y) return null;
  return [coord.x, coord.y];
}

/**
 * Extract a stop's coordinates as LatLngTuple.
 */
export function stopToLatLng(stop: Stop | undefined | null): LatLngTuple | null {
  if (!stop?.station?.coordinate) return null;
  return toLatLng(stop.station.coordinate);
}

/**
 * Extract all route points from a connection for drawing a polyline.
 * Includes origin, intermediate passList stops, section endpoints, and destination.
 */
export function extractRoutePoints(connection: Connection): LatLngTuple[] {
  const points: LatLngTuple[] = [];
  const seen = new Set<string>();

  const addPoint = (coord: LatLngTuple | null) => {
    if (!coord) return;
    const key = `${coord[0]},${coord[1]}`;
    if (!seen.has(key)) {
      seen.add(key);
      points.push(coord);
    }
  };

  for (const section of connection.sections) {
    // Section departure
    addPoint(stopToLatLng(section.departure));

    // Intermediate stops from journey passList
    if (section.journey?.passList) {
      for (const passStop of section.journey.passList) {
        addPoint(stopToLatLng(passStop));
      }
    }

    // Section arrival
    addPoint(stopToLatLng(section.arrival));
  }

  return points;
}

/**
 * Extract marker data for origin, destination, and transfer stations.
 */
export interface StationMarker {
  position: LatLngTuple;
  name: string;
  type: 'origin' | 'destination' | 'transfer';
  time?: string;
  platform?: string;
}

export function extractMarkers(connection: Connection): StationMarker[] {
  const markers: StationMarker[] = [];

  // Origin
  const originPos = stopToLatLng(connection.from);
  if (originPos) {
    markers.push({
      position: originPos,
      name: connection.from.station.name,
      type: 'origin',
      time: connection.from.departure ?? undefined,
      platform: connection.from.platform ?? undefined,
    });
  }

  // Transfer stations (section boundaries between journey sections)
  for (let i = 0; i < connection.sections.length - 1; i++) {
    const arrivalStop = connection.sections[i].arrival;
    const pos = stopToLatLng(arrivalStop);
    if (pos) {
      markers.push({
        position: pos,
        name: arrivalStop.station.name,
        type: 'transfer',
        time: arrivalStop.arrival ?? undefined,
        platform: arrivalStop.platform ?? undefined,
      });
    }
  }

  // Destination
  const destPos = stopToLatLng(connection.to);
  if (destPos) {
    markers.push({
      position: destPos,
      name: connection.to.station.name,
      type: 'destination',
      time: connection.to.arrival ?? undefined,
      platform: connection.to.platform ?? undefined,
    });
  }

  return markers;
}
