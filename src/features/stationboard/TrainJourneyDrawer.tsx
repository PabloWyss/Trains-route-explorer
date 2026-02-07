import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { searchConnections } from '../../api/transportApi';
import { formatTime, formatDuration } from '../../utils/formatters';
import type { StationboardEntry, Location, Stop } from '../../types/api';
import styles from './TrainJourneyDrawer.module.scss';

interface TrainJourneyDrawerProps {
  entry: StationboardEntry;
  station: Location;
  onClose: () => void;
}

function getCapacityLabel(val: string | null): { text: string; level: number } {
  switch (val) {
    case '1':
      return { text: 'Low occupancy', level: 1 };
    case '2':
      return { text: 'Medium occupancy', level: 2 };
    case '3':
      return { text: 'High occupancy', level: 3 };
    default:
      return { text: 'No data', level: 0 };
  }
}

function CapacityMeter({ label, value }: { label: string; value: string | null }) {
  const { text, level } = getCapacityLabel(value);
  return (
    <div className={styles.capacityMeter}>
      <span className={styles.capacityLabel}>{label}</span>
      <div className={styles.capacityTrack}>
        <div
          className={`${styles.capacityFill} ${styles[`capacityLevel${level}`]}`}
          style={{ width: level > 0 ? `${(level / 3) * 100}%` : '0%' }}
        />
        <div className={styles.capacitySegments}>
          <span /><span /><span />
        </div>
      </div>
      <span className={styles.capacityText}>{text}</span>
    </div>
  );
}

/** CSS art train composition */
function TrainComposition({
  category,
  cap1st,
  cap2nd,
  numStops,
}: {
  category: string;
  cap1st: string | null;
  cap2nd: string | null;
  numStops: number;
}) {
  const cat = category.toUpperCase();

  // Determine number of wagons based on category (visual estimate)
  let numFirst = 1;
  let numSecond = 2;
  if (cat.startsWith('IC') || cat.startsWith('EC')) {
    numFirst = 2;
    numSecond = 4;
  } else if (cat.startsWith('IR')) {
    numFirst = 1;
    numSecond = 3;
  } else if (cat.startsWith('S')) {
    numFirst = 1;
    numSecond = 2;
  } else if (cat === 'BUS' || cat === 'TRAM') {
    numFirst = 0;
    numSecond = 1;
  }

  // If we have stop data, scale wagons slightly
  if (numStops > 15) {
    numSecond = Math.min(numSecond + 1, 6);
  }

  const cap1Level = getCapacityLabel(cap1st).level;
  const cap2Level = getCapacityLabel(cap2nd).level;

  function getWagonColor(level: number): string {
    if (level === 1) return styles.wagonGreen;
    if (level === 2) return styles.wagonOrange;
    if (level === 3) return styles.wagonRed;
    return styles.wagonDefault;
  }

  const wagons: { cls: string; colorClass: string; label: string }[] = [];

  // 1st class wagons
  for (let i = 0; i < numFirst; i++) {
    wagons.push({ cls: '1', colorClass: getWagonColor(cap1Level), label: '1' });
  }

  // Restaurant car for IC/EC trains
  if (cat.startsWith('IC') || cat.startsWith('EC')) {
    wagons.push({ cls: 'R', colorClass: styles.wagonRestaurant, label: 'R' });
  }

  // 2nd class wagons
  for (let i = 0; i < numSecond; i++) {
    wagons.push({ cls: '2', colorClass: getWagonColor(cap2Level), label: '2' });
  }

  return (
    <div className={styles.trainComp}>
      <div className={styles.trainCompLabel}>Train formation</div>
      <div className={styles.trainDiagram}>
        {/* Locomotive */}
        <div className={styles.locomotive}>
          <div className={styles.locoBody}>
            <div className={styles.locoCab} />
            <div className={styles.locoFront} />
          </div>
          <div className={styles.locoWheels}>
            <span /><span /><span />
          </div>
        </div>

        {/* Track line */}
        <div className={styles.trackLine} />

        {/* Wagons */}
        <div className={styles.wagons}>
          {wagons.map((w, i) => (
            <div
              key={i}
              className={`${styles.wagon} ${w.colorClass}`}
              style={{ animationDelay: `${(i + 1) * 80}ms` }}
            >
              <span className={styles.wagonLabel}>{w.label}</span>
              <div className={styles.wagonWindows}>
                {Array.from({ length: w.cls === 'R' ? 2 : 3 }).map((_, j) => (
                  <span key={j} className={styles.wagonWindow} />
                ))}
              </div>
              <div className={styles.wagonWheels}>
                <span /><span />
              </div>
            </div>
          ))}
        </div>

        {/* Direction arrow */}
        <div className={styles.directionArrow}>
          <span>→</span>
        </div>
      </div>

      {/* Legend */}
      <div className={styles.trainCompLegend}>
        <span className={styles.legendItem}>
          <span className={`${styles.legendSwatch} ${styles.wagonGreen}`} /> Low
        </span>
        <span className={styles.legendItem}>
          <span className={`${styles.legendSwatch} ${styles.wagonOrange}`} /> Medium
        </span>
        <span className={styles.legendItem}>
          <span className={`${styles.legendSwatch} ${styles.wagonRed}`} /> High
        </span>
        <span className={styles.legendItem}>
          <span className={`${styles.legendSwatch} ${styles.wagonDefault}`} /> No data
        </span>
        {(cat.startsWith('IC') || cat.startsWith('EC')) && (
          <span className={styles.legendItem}>
            <span className={`${styles.legendSwatch} ${styles.wagonRestaurant}`} /> Restaurant
          </span>
        )}
      </div>
    </div>
  );
}

function StopDot({
  type,
}: {
  type: 'origin' | 'intermediate' | 'current' | 'destination' | 'future';
}) {
  return (
    <div className={`${styles.dot} ${styles[`dot_${type}`]}`}>
      {type === 'current' && (
        <div className={styles.dotPulse} />
      )}
    </div>
  );
}

function getStopType(
  index: number,
  total: number,
  now: number,
  arrTimestamp: number | null,
  depTimestamp: number | null
): 'origin' | 'destination' | 'current' | 'intermediate' | 'future' {
  if (index === 0) return 'origin';
  if (index === total - 1) return 'destination';

  const ts = arrTimestamp ?? depTimestamp ?? 0;
  if (ts === 0) return 'intermediate';

  const tsMs = ts * 1000;
  if (Math.abs(now - tsMs) < 2 * 60 * 1000) return 'current';
  if (tsMs > now) return 'future';
  return 'intermediate';
}

export function TrainJourneyDrawer({
  entry,
  station,
  onClose,
}: TrainJourneyDrawerProps) {
  const depTime = entry.stop.departure;
  const dateStr = depTime ? depTime.split('T')[0] : undefined;
  const timeStr = depTime
    ? depTime.split('T')[1]?.substring(0, 5)
    : undefined;

  // Fetch the connection from this station to the train's destination
  const { data, isLoading, error } = useQuery({
    queryKey: ['trainJourney', station.name, entry.to, dateStr, timeStr],
    queryFn: () =>
      searchConnections({
        from: station.id ?? station.name,
        to: entry.to,
        date: dateStr,
        time: timeStr,
        limit: 4,
      }),
    enabled: !!depTime,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  // Find the matching section in the connections (same train category + number)
  const journey = useMemo(() => {
    if (!data?.connections) return null;
    for (const conn of data.connections) {
      for (const section of conn.sections) {
        if (
          section.journey &&
          section.journey.category === entry.category &&
          section.journey.number === entry.number
        ) {
          return { section, connection: conn };
        }
      }
    }
    // Fallback: just return the first connection's first journey section
    for (const conn of data.connections) {
      for (const section of conn.sections) {
        if (section.journey) {
          return { section, connection: conn };
        }
      }
    }
    return null;
  }, [data, entry.category, entry.number]);

  const passList: Stop[] = journey?.section.journey?.passList ?? [];
  const journeyData = journey?.section.journey;
  const now = Date.now();

  // Resolve capacity from multiple sources:
  // 1. Journey data from connections API
  // 2. Stationboard entry prognosis
  // 3. Connection-level data
  const cap1st =
    journeyData?.capacity1st ??
    entry.stop.prognosis?.capacity1st ??
    journey?.connection.capacity1st ??
    null;
  const cap2nd =
    journeyData?.capacity2nd ??
    entry.stop.prognosis?.capacity2nd ??
    journey?.connection.capacity2nd ??
    null;

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div className={styles.drawer} role="dialog" aria-label={`${entry.name} journey details`}>
      <div className={styles.drawerHeader}>
        <div className={styles.trainInfo}>
          <span className={styles.trainBadge}>
            {entry.category} {entry.number}
          </span>
          <span className={styles.trainDirection}>
            → {entry.to}
          </span>
        </div>
        <button
          className={styles.backBtn}
          onClick={onClose}
          type="button"
          aria-label="Back to departures"
        >
          ← Back
        </button>
      </div>

      {journeyData?.operator && (
        <div className={styles.operatorRow}>
          Operated by <strong>{journeyData.operator}</strong>
        </div>
      )}

      {/* Train composition visualizer */}
      {!isLoading && !error && (
        <TrainComposition
          category={entry.category}
          cap1st={cap1st}
          cap2nd={cap2nd}
          numStops={passList.length}
        />
      )}

      {/* Capacity bars */}
      {(cap1st || cap2nd) && (
        <div className={styles.capacitySection}>
          <CapacityMeter label="1st class" value={cap1st} />
          <CapacityMeter label="2nd class" value={cap2nd} />
        </div>
      )}

      {/* Journey duration */}
      {journey?.connection.duration && (
        <div className={styles.durationRow}>
          <span className={styles.durationIcon}>⏱</span>
          <span>
            Total journey: <strong>{formatDuration(journey.connection.duration)}</strong>
          </span>
          <span className={styles.stopCount}>
            {passList.length > 0 ? `${passList.length} stops` : ''}
          </span>
        </div>
      )}

      {/* Timeline */}
      <div className={styles.timeline}>
        {isLoading && (
          <div className={styles.timelineLoading}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className={styles.timelineSkeleton}>
                <div className={styles.skelCircle} />
                <div className={styles.skelLines}>
                  <div className={styles.skelLine} style={{ width: '40%' }} />
                  <div className={styles.skelLine} style={{ width: '65%' }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {error && (
          <div className={styles.timelineError}>
            Could not load journey details.
          </div>
        )}

        {!isLoading && !error && passList.length === 0 && (
          <div className={styles.timelineEmpty}>
            <div className={styles.stopRow}>
              <StopDot type="origin" />
              <div className={styles.stopInfo}>
                <span className={styles.stopName}>{station.name}</span>
                <span className={styles.stopTime}>
                  dep. {formatTime(entry.stop.departure)}
                </span>
                {entry.stop.platform && (
                  <span className={styles.stopPlatform}>Pl. {entry.stop.platform}</span>
                )}
              </div>
            </div>
            <div className={styles.lineSegment} />
            <div className={styles.stopRow}>
              <StopDot type="destination" />
              <div className={styles.stopInfo}>
                <span className={styles.stopName}>{entry.to}</span>
              </div>
            </div>
          </div>
        )}

        {passList.map((stop, i) => {
          const type = getStopType(
            i,
            passList.length,
            now,
            stop.arrivalTimestamp,
            stop.departureTimestamp
          );
          const isPast = type === 'intermediate' || type === 'origin';

          return (
            <div
              key={i}
              className={styles.stopRow}
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <div className={styles.dotColumn}>
                <StopDot type={type} />
                {i < passList.length - 1 && (
                  <div
                    className={`${styles.lineSegment} ${
                      isPast ? styles.linePast : styles.lineFuture
                    }`}
                  />
                )}
              </div>

              <div className={`${styles.stopInfo} ${type === 'current' ? styles.stopCurrent : ''}`}>
                <span className={styles.stopName}>{stop.station.name}</span>
                <div className={styles.stopMeta}>
                  {stop.arrival && (
                    <span className={styles.stopTime}>
                      arr. {formatTime(stop.arrival)}
                    </span>
                  )}
                  {stop.departure && (
                    <span className={styles.stopTime}>
                      dep. {formatTime(stop.departure)}
                    </span>
                  )}
                  {stop.platform && (
                    <span className={styles.stopPlatform}>Pl. {stop.platform}</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
