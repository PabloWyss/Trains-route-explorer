import type { Section, Stop } from '../../types/api';
import { formatTime } from '../../utils/formatters';
import styles from './LegTimeline.module.scss';

interface LegTimelineProps {
  section: Section;
  index: number;
}

function IntermediateStop({ stop }: { stop: Stop }) {
  return (
    <div className={styles.intermediateStop}>
      <div className={styles.intermediateDot} aria-hidden="true" />
      <span className={styles.intermediateTime}>
        {formatTime(stop.arrival ?? stop.departure)}
      </span>
      <span className={styles.intermediateName}>{stop.station.name}</span>
      {stop.platform && (
        <span className={styles.intermediatePlatform}>Pl. {stop.platform}</span>
      )}
    </div>
  );
}

export function LegTimeline({ section, index }: LegTimelineProps) {
  const { journey, walk, departure, arrival } = section;
  const isWalk = walk !== null && journey === null;

  // Get intermediate stops (exclude first and last from passList)
  const intermediateStops =
    journey?.passList?.slice(1, -1).filter((s) => s.station?.name) ?? [];

  return (
    <div className={styles.leg}>
      {/* Departure */}
      <div className={styles.stop}>
        <div className={`${styles.dot} ${index === 0 ? styles.dotOrigin : styles.dotTransfer}`} aria-hidden="true" />
        <div className={styles.stopInfo}>
          <div className={styles.stopMain}>
            <span className={styles.time}>{formatTime(departure.departure)}</span>
            <span className={styles.stationName}>{departure.station.name}</span>
          </div>
          {departure.platform && (
            <span className={styles.platformTag}>Platform {departure.platform}</span>
          )}
        </div>
      </div>

      {/* Journey line with service info */}
      <div className={styles.journeyLine}>
        <div className={styles.line} aria-hidden="true" />
        <div className={styles.serviceInfo}>
          {isWalk ? (
            <span className={styles.walkBadge}>Walk</span>
          ) : journey ? (
            <>
              <span className={styles.categoryBadge}>
                {journey.category} {journey.number}
              </span>
              <span className={styles.direction}>
                → {journey.to}
              </span>
            </>
          ) : null}
        </div>

        {/* Intermediate stops */}
        {intermediateStops.length > 0 && (
          <details className={styles.stopsDetails}>
            <summary className={styles.stopsSummary}>
              {intermediateStops.length} intermediate stop{intermediateStops.length !== 1 ? 's' : ''}
            </summary>
            <div className={styles.intermediateList}>
              {intermediateStops.map((stop, i) => (
                <IntermediateStop key={i} stop={stop} />
              ))}
            </div>
          </details>
        )}
      </div>

      {/* Arrival */}
      <div className={styles.stop}>
        <div className={styles.dot} aria-hidden="true" />
        <div className={styles.stopInfo}>
          <div className={styles.stopMain}>
            <span className={styles.time}>{formatTime(arrival.arrival)}</span>
            <span className={styles.stationName}>{arrival.station.name}</span>
          </div>
          {arrival.platform && (
            <span className={styles.platformTag}>Platform {arrival.platform}</span>
          )}
        </div>
      </div>
    </div>
  );
}
