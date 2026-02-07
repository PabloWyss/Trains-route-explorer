import { useEffect, useRef } from 'react';
import type { Connection } from '../../types/api';
import { ConnectionCard } from './ConnectionCard';
import styles from './ConnectionList.module.scss';

interface ConnectionListProps {
  connections: Connection[];
  selectedIndex: number | null;
  onSelect: (index: number) => void;
  isLoading: boolean;
  error: Error | null;
  hasSearched: boolean;
  onRetry: () => void;
  onLoadMore: () => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
}

function SkeletonCard() {
  return (
    <div className={styles.skeleton}>
      <div className={styles.skeletonLine} style={{ width: '60%' }} />
      <div className={styles.skeletonLine} style={{ width: '40%' }} />
      <div className={styles.skeletonLine} style={{ width: '30%' }} />
    </div>
  );
}

export function ConnectionList({
  connections,
  selectedIndex,
  onSelect,
  isLoading,
  error,
  hasSearched,
  onRetry,
  onLoadMore,
  hasNextPage,
  isFetchingNextPage,
}: ConnectionListProps) {
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Intersection observer for infinite scroll
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          onLoadMore();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, onLoadMore]);

  if (isLoading) {
    return (
      <section className={styles.section} aria-label="Loading connections">
        <h2 className={styles.heading}>Connections</h2>
        <div className={styles.list}>
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className={styles.section} aria-label="Connection search error">
        <h2 className={styles.heading}>Connections</h2>
        <div className={styles.errorState}>
          <p className={styles.errorMessage}>
            Failed to load connections. Please try again.
          </p>
          <button className={styles.retryBtn} onClick={onRetry} type="button">
            Retry
          </button>
        </div>
      </section>
    );
  }

  if (hasSearched && connections.length === 0) {
    return (
      <section className={styles.section} aria-label="No connections found">
        <h2 className={styles.heading}>Connections</h2>
        <div className={styles.emptyState}>
          <p>No connections found for this route and time.</p>
          <p className={styles.emptyHint}>
            Try a different time or check your station names.
          </p>
        </div>
      </section>
    );
  }

  if (!hasSearched) return null;

  return (
    <section className={styles.section} aria-label="Connection results">
      <h2 className={styles.heading}>
        {connections.length} connection{connections.length !== 1 ? 's' : ''} found
      </h2>
      <div className={styles.list} role="list">
        {connections.map((conn, index) => (
          <ConnectionCard
            key={index}
            connection={conn}
            isSelected={selectedIndex === index}
            onClick={() => onSelect(index)}
            index={index}
          />
        ))}

        {/* Loading skeletons while fetching next page */}
        {isFetchingNextPage &&
          Array.from({ length: 3 }).map((_, i) => (
            <SkeletonCard key={`skel-${i}`} />
          ))}
      </div>

      {/* Scroll sentinel for triggering next page load */}
      {hasNextPage && (
        <div ref={sentinelRef} className={styles.sentinel} aria-hidden="true" />
      )}

      {!hasNextPage && connections.length > 6 && (
        <p className={styles.endMessage}>No more connections available.</p>
      )}
    </section>
  );
}
