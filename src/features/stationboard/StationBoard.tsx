import { useState, useEffect, useRef, useCallback } from 'react';
import { useStationBoard } from '../../hooks/useStationBoard';
import { formatTime } from '../../utils/formatters';
import { TrainJourneyDrawer } from './TrainJourneyDrawer';
import { DepartureInsights } from './DepartureInsights';
import type { Location, StationboardEntry } from '../../types/api';
import styles from './StationBoard.module.scss';

interface StationBoardProps {
  station: Location;
  onClose: () => void;
}

function LiveClock() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const h = time.getHours().toString().padStart(2, '0');
  const m = time.getMinutes().toString().padStart(2, '0');
  const s = time.getSeconds().toString().padStart(2, '0');

  return (
    <span className={styles.clock}>
      <span className={styles.clockDigits}>{h}</span>
      <span className={styles.clockSep}>:</span>
      <span className={styles.clockDigits}>{m}</span>
      <span className={styles.clockSep}>:</span>
      <span className={styles.clockDigits}>{s}</span>
    </span>
  );
}

function getCategoryClass(category: string): string {
  const cat = category.toUpperCase();
  if (cat.startsWith('IC')) return styles.catIC;
  if (cat.startsWith('IR')) return styles.catIR;
  if (cat.startsWith('S')) return styles.catS;
  if (cat === 'BUS') return styles.catBus;
  if (cat === 'TRAM') return styles.catTram;
  return styles.catOther;
}

/** Returns a class for the occupancy level */
function getOccupancyLevel(val: string | null | undefined): number {
  if (val === '1') return 1;
  if (val === '2') return 2;
  if (val === '3') return 3;
  return 0;
}

function OccupancyDots({ entry }: { entry: StationboardEntry }) {
  const cap1 = getOccupancyLevel(entry.stop.prognosis?.capacity1st);
  const cap2 = getOccupancyLevel(entry.stop.prognosis?.capacity2nd);

  if (cap1 === 0 && cap2 === 0) return null;

  return (
    <span className={styles.occupancyDots} title={`1st: ${cap1 > 0 ? cap1 + '/3' : 'N/A'}, 2nd: ${cap2 > 0 ? cap2 + '/3' : 'N/A'}`}>
      {[cap1, cap2].map((level, i) => (
        <span
          key={i}
          className={`${styles.occDot} ${
            level === 1 ? styles.occLow :
            level === 2 ? styles.occMed :
            level === 3 ? styles.occHigh :
            styles.occNone
          }`}
        />
      ))}
    </span>
  );
}

/** Ambient time-of-day gradient for the header */
function getAmbientGradient(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 8) {
    // Dawn - warm gold/pink
    return 'linear-gradient(135deg, rgba(255,183,77,0.12) 0%, rgba(244,143,177,0.08) 100%)';
  } else if (hour >= 8 && hour < 12) {
    // Morning - soft blue
    return 'linear-gradient(135deg, rgba(100,181,246,0.1) 0%, rgba(129,212,250,0.06) 100%)';
  } else if (hour >= 12 && hour < 17) {
    // Afternoon - bright warm
    return 'linear-gradient(135deg, rgba(255,213,79,0.1) 0%, rgba(255,183,77,0.06) 100%)';
  } else if (hour >= 17 && hour < 20) {
    // Evening - sunset orange
    return 'linear-gradient(135deg, rgba(255,138,101,0.12) 0%, rgba(186,104,200,0.08) 100%)';
  } else {
    // Night - deep blue/purple
    return 'linear-gradient(135deg, rgba(63,81,181,0.12) 0%, rgba(48,63,159,0.08) 100%)';
  }
}

export function StationBoard({ station, onClose }: StationBoardProps) {
  const {
    departures,
    isLoading,
    error,
    lastUpdated,
    fetchMore,
    hasMore,
    isFetchingMore,
  } = useStationBoard(station.id);
  const [selectedEntry, setSelectedEntry] = useState<StationboardEntry | null>(
    null
  );
  const sentinelRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);

  // Infinite scroll: observe the sentinel at the bottom of rows
  const handleIntersection = useCallback(
    (entries: IntersectionObserverEntry[]) => {
      const [entry] = entries;
      if (entry.isIntersecting && hasMore && !isFetchingMore) {
        fetchMore();
      }
    },
    [fetchMore, hasMore, isFetchingMore]
  );

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(handleIntersection, {
      root: rowsRef.current,
      rootMargin: '100px',
      threshold: 0,
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [handleIntersection]);

  const ambientBg = getAmbientGradient();

  // If a train journey drawer is open, show that instead of the rows
  if (selectedEntry) {
    return (
      <div
        className={styles.board}
        role="region"
        aria-label={`Journey details for ${selectedEntry.name}`}
      >
        <TrainJourneyDrawer
          entry={selectedEntry}
          station={station}
          onClose={() => setSelectedEntry(null)}
        />
      </div>
    );
  }

  return (
    <div
      className={styles.board}
      role="region"
      aria-label={`Departures from ${station.name}`}
    >
      {/* Board header with ambient gradient */}
      <div className={styles.header} style={{ backgroundImage: ambientBg }}>
        <div className={styles.headerLeft}>
          <div className={styles.headerIcon} aria-hidden="true">
            <div className={styles.trainIcon} />
          </div>
          <div>
            <h3 className={styles.stationName}>{station.name}</h3>
            <span className={styles.subtitle}>Live departures</span>
          </div>
        </div>
        <div className={styles.headerRight}>
          <LiveClock />
          <button
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close departure board"
            type="button"
          >
            &times;
          </button>
        </div>
      </div>

      {/* Column headers */}
      <div className={styles.colHeaders}>
        <span className={styles.colTime}>Time</span>
        <span className={styles.colTrain}>Train</span>
        <span className={styles.colDest}>Destination</span>
        <span className={styles.colOcc} title="Occupancy">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        </span>
        <span className={styles.colPlat}>Pl.</span>
      </div>

      {/* Departure rows - scrollable */}
      <div className={styles.rows} ref={rowsRef}>
        {isLoading && (
          <div className={styles.loadingState}>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className={styles.skeletonRow}>
                <div
                  className={styles.skeletonCell}
                  style={{ width: '60px' }}
                />
                <div
                  className={styles.skeletonCell}
                  style={{ width: '55px' }}
                />
                <div className={styles.skeletonCell} style={{ flex: 1 }} />
                <div
                  className={styles.skeletonCell}
                  style={{ width: '30px' }}
                />
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className={styles.errorState}>Failed to load departures.</div>
        )}

        {!isLoading && !error && departures.length === 0 && (
          <div className={styles.emptyState}>No upcoming departures.</div>
        )}

        {departures.map((entry, i) => {
          const delay = entry.stop.delay;
          const hasDelay = delay !== null && delay > 0;
          const scheduledTime = formatTime(entry.stop.departure);
          const prognosisTime = entry.stop.prognosis?.departure
            ? formatTime(entry.stop.prognosis.departure)
            : null;

          return (
            <button
              key={`${entry.name}-${entry.stop.departure}-${i}`}
              type="button"
              className={`${styles.row} ${styles.rowClickable} ${hasDelay ? styles.rowDelayed : ''}`}
              style={{ animationDelay: `${Math.min(i, 15) * 40}ms` }}
              onClick={() => setSelectedEntry(entry)}
              aria-label={`${entry.category} ${entry.number} to ${entry.to}, departing ${scheduledTime}${hasDelay ? `, delayed ${delay} minutes` : ''}`}
            >
              <span className={styles.cellTime}>
                <span className={hasDelay ? styles.timeStruck : ''}>
                  {scheduledTime}
                </span>
                {hasDelay && prognosisTime && (
                  <span className={styles.delayTime}>{prognosisTime}</span>
                )}
                {hasDelay && (
                  <span className={styles.delayBadge}>+{delay}&prime;</span>
                )}
              </span>

              <span className={styles.cellTrain}>
                <span
                  className={`${styles.categoryBadge} ${getCategoryClass(entry.category)}`}
                >
                  {entry.category}{' '}
                  <span className={styles.trainNumber}>{entry.number}</span>
                </span>
              </span>

              <span className={styles.cellDest}>{entry.to}</span>

              <span className={styles.cellOcc}>
                <OccupancyDots entry={entry} />
              </span>

              <span className={styles.cellPlat}>
                {entry.stop.platform || '—'}
              </span>
            </button>
          );
        })}

        {/* Sentinel for infinite scroll */}
        <div ref={sentinelRef} className={styles.sentinel}>
          {isFetchingMore && (
            <div className={styles.loadMoreSpinner}>
              <div className={styles.spinner} />
              <span>Loading more departures…</span>
            </div>
          )}
          {!hasMore && departures.length > 0 && (
            <div className={styles.endMessage}>
              All departures loaded
            </div>
          )}
        </div>
      </div>

      {/* Departure insights */}
      {departures.length > 0 && (
        <DepartureInsights departures={departures} />
      )}

      {/* Footer */}
      <div className={styles.footer}>
        <span className={styles.footerDot} aria-hidden="true" />
        <span>Auto-refreshing every 30s</span>
        <span className={styles.departureCount}>
          {departures.length} departures
        </span>
        {lastUpdated && (
          <span className={styles.footerTime}>
            Last update: {lastUpdated.toLocaleTimeString()}
          </span>
        )}
      </div>
    </div>
  );
}
