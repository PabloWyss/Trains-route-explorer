import type { Connection } from '../../types/api';
import { formatTime, formatDuration, countTransfers } from '../../utils/formatters';
import styles from './ConnectionCard.module.scss';

interface ConnectionCardProps {
  connection: Connection;
  isSelected: boolean;
  onClick: () => void;
  index: number;
}

export function ConnectionCard({
  connection,
  isSelected,
  onClick,
  index,
}: ConnectionCardProps) {
  const departureTime = formatTime(connection.from.departure);
  const arrivalTime = formatTime(connection.to.arrival);
  const duration = formatDuration(connection.duration);
  const transfers = countTransfers(connection.sections);
  const products = connection.products ?? [];

  return (
    <button
      className={`${styles.card} ${isSelected ? styles.selected : ''}`}
      onClick={onClick}
      aria-label={`Connection ${index + 1}: ${departureTime} to ${arrivalTime}, ${duration}, ${transfers} transfer${transfers !== 1 ? 's' : ''}`}
      type="button"
    >
      <div className={styles.times}>
        <span className={styles.departure}>{departureTime}</span>
        <span className={styles.arrow} aria-hidden="true">→</span>
        <span className={styles.arrival}>{arrivalTime}</span>
      </div>

      <div className={styles.meta}>
        <span className={styles.duration}>{duration}</span>
        <span className={styles.separator} aria-hidden="true">·</span>
        <span className={styles.transfers}>
          {transfers === 0
            ? 'Direct'
            : `${transfers} transfer${transfers !== 1 ? 's' : ''}`}
        </span>
      </div>

      {products.length > 0 && (
        <div className={styles.products}>
          {products.map((product, i) => (
            <span key={`${product}-${i}`} className={styles.badge}>
              {product}
            </span>
          ))}
        </div>
      )}

      {(connection.from.platform || connection.to.platform) && (
        <div className={styles.platforms}>
          {connection.from.platform && (
            <span className={styles.platform}>
              Pl. {connection.from.platform}
            </span>
          )}
          {connection.to.platform && (
            <span className={styles.platform}>
              → Pl. {connection.to.platform}
            </span>
          )}
        </div>
      )}
    </button>
  );
}
