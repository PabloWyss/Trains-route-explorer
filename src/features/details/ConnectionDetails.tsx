import type { Connection } from '../../types/api';
import { formatTime, formatDuration, countTransfers, calculateWaitMinutes } from '../../utils/formatters';
import { LegTimeline } from './LegTimeline';
import styles from './ConnectionDetails.module.scss';

interface ConnectionDetailsProps {
  connection: Connection;
  onClose: () => void;
}

export function ConnectionDetails({ connection, onClose }: ConnectionDetailsProps) {
  const transfers = countTransfers(connection.sections);

  return (
    <div className={styles.panel} role="region" aria-label="Connection details">
      <div className={styles.header}>
        <div className={styles.summary}>
          <h3 className={styles.title}>
            {connection.from.station.name}
            <span className={styles.titleArrow}> → </span>
            {connection.to.station.name}
          </h3>
          <div className={styles.meta}>
            <span>
              {formatTime(connection.from.departure)} – {formatTime(connection.to.arrival)}
            </span>
            <span className={styles.dot}>·</span>
            <span>{formatDuration(connection.duration)}</span>
            <span className={styles.dot}>·</span>
            <span>
              {transfers === 0 ? 'Direct' : `${transfers} transfer${transfers !== 1 ? 's' : ''}`}
            </span>
          </div>
        </div>
        <button
          className={styles.closeBtn}
          onClick={onClose}
          aria-label="Close details"
          type="button"
        >
          ✕
        </button>
      </div>

      <div className={styles.timeline}>
        {connection.sections.map((section, index) => {
          // Calculate transfer wait time between this and next section
          let waitMinutes: number | null = null;
          if (index < connection.sections.length - 1) {
            const nextSection = connection.sections[index + 1];
            waitMinutes = calculateWaitMinutes(
              section.arrival.arrival,
              nextSection.departure.departure
            );
          }

          return (
            <div key={index}>
              <LegTimeline section={section} index={index} />

              {waitMinutes !== null && waitMinutes > 0 && (
                <div className={styles.transfer}>
                  <div className={styles.transferIcon} aria-hidden="true">⇌</div>
                  <span className={styles.transferText}>
                    Transfer · {waitMinutes} min
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
