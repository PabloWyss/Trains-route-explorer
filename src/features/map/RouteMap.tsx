import { useEffect, useMemo, useRef } from 'react';
import {
  MapContainer,
  TileLayer,
  Polyline,
  Marker,
  Popup,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import type { Connection } from '../../types/api';
import { extractRoutePoints, extractMarkers, type StationMarker } from '../../utils/coordinates';
import { formatTime } from '../../utils/formatters';
import styles from './RouteMap.module.scss';

import 'leaflet/dist/leaflet.css';

// Fix default marker icon issue with bundlers
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// Custom marker icons
function createIcon(color: string, size: number = 12): L.DivIcon {
  return L.divIcon({
    className: '',
    html: `<div style="
      width: ${size}px;
      height: ${size}px;
      border-radius: 50%;
      background: ${color};
      border: 2px solid white;
      box-shadow: 0 1px 4px rgba(0,0,0,0.3);
    "></div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

const originIcon = createIcon('#c60018', 16);
const destinationIcon = createIcon('#c60018', 16);
const transferIcon = createIcon('#f57c00', 12);

// Switzerland center
const SWITZERLAND_CENTER: L.LatLngExpression = [46.8, 8.2];
const DEFAULT_ZOOM = 8;

/**
 * Sub-component that fits the map bounds when route changes.
 */
function MapBoundsUpdater({ connection }: { connection: Connection | null }) {
  const map = useMap();
  const prevConnectionRef = useRef<Connection | null>(null);

  useEffect(() => {
    if (!connection) {
      // Reset to Switzerland view
      if (prevConnectionRef.current) {
        map.setView(SWITZERLAND_CENTER, DEFAULT_ZOOM, { animate: true });
      }
      prevConnectionRef.current = null;
      return;
    }

    // Only update if connection changed
    if (prevConnectionRef.current === connection) return;
    prevConnectionRef.current = connection;

    const points = extractRoutePoints(connection);
    if (points.length >= 2) {
      const bounds = L.latLngBounds(points.map((p) => L.latLng(p[0], p[1])));
      map.fitBounds(bounds, { padding: [50, 50], animate: true, maxZoom: 13 });
    }
  }, [connection, map]);

  return null;
}

interface RouteMapProps {
  connection: Connection | null;
}

export function RouteMap({ connection }: RouteMapProps) {
  const routePoints = useMemo(
    () => (connection ? extractRoutePoints(connection) : []),
    [connection]
  );

  const markers = useMemo(
    () => (connection ? extractMarkers(connection) : []),
    [connection]
  );

  const getIcon = (marker: StationMarker) => {
    switch (marker.type) {
      case 'origin':
        return originIcon;
      case 'destination':
        return destinationIcon;
      case 'transfer':
        return transferIcon;
    }
  };

  return (
    <div className={styles.mapContainer}>
      <MapContainer
        center={SWITZERLAND_CENTER}
        zoom={DEFAULT_ZOOM}
        className={styles.map}
        scrollWheelZoom={true}
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapBoundsUpdater connection={connection} />

        {routePoints.length >= 2 && (
          <Polyline
            positions={routePoints}
            pathOptions={{
              color: '#c60018',
              weight: 3,
              opacity: 0.8,
              dashArray: '8, 6',
            }}
          />
        )}

        {markers.map((marker, index) => (
          <Marker key={index} position={marker.position} icon={getIcon(marker)}>
            <Popup>
              <div className={styles.popup}>
                <strong>{marker.name}</strong>
                {marker.time && (
                  <span>{formatTime(marker.time)}</span>
                )}
                {marker.platform && (
                  <span>Platform {marker.platform}</span>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
