import { useMemo, useState, useEffect } from 'react';
import type { StationboardEntry } from '../../types/api';
import styles from './DepartureInsights.module.scss';

interface DepartureInsightsProps {
  departures: StationboardEntry[];
}

interface CategoryStat {
  category: string;
  count: number;
  color: string;
}

function getCatColor(cat: string): string {
  const c = cat.toUpperCase();
  if (c.startsWith('IC')) return '#c60018';
  if (c.startsWith('IR')) return '#7b2d8b';
  if (c.startsWith('S')) return '#2563eb';
  if (c === 'BUS') return '#047857';
  if (c === 'TRAM' || c === 'T') return '#0891b2';
  if (c.startsWith('RE')) return '#64748b';
  return '#455a64';
}

function NextTrainCountdown({ departures }: { departures: StationboardEntry[] }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Find the next departure that hasn't left yet
  const next = useMemo(() => {
    for (const dep of departures) {
      const ts = dep.stop.departureTimestamp;
      if (ts && ts * 1000 > now) {
        return dep;
      }
    }
    return departures[0] ?? null;
  }, [departures, now]);

  if (!next) return null;

  const depTs = next.stop.departureTimestamp;
  const diffSec = depTs ? Math.max(0, Math.floor((depTs * 1000 - now) / 1000)) : 0;
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;

  return (
    <div className={styles.countdownCard}>
      <div className={styles.countdownLabel}>Next departure</div>
      <div className={styles.countdownValue}>
        {diffSec <= 0 ? (
          <span className={styles.countdownNow}>NOW</span>
        ) : (
          <>
            <span className={styles.countdownDigit}>
              {mins.toString().padStart(2, '0')}
            </span>
            <span className={styles.countdownSep}>:</span>
            <span className={styles.countdownDigit}>
              {secs.toString().padStart(2, '0')}
            </span>
          </>
        )}
      </div>
      <div className={styles.countdownTrain}>
        {next.category} {next.number} → {next.to}
      </div>
    </div>
  );
}

export function DepartureInsights({ departures }: DepartureInsightsProps) {
  const stats = useMemo<CategoryStat[]>(() => {
    const map = new Map<string, number>();
    for (const dep of departures) {
      const cat = dep.category.toUpperCase();
      // Normalize: IC, ICE -> IC; IR -> IR; S1,S2 -> S; etc.
      let key = cat;
      if (cat.startsWith('IC')) key = 'IC';
      else if (cat.startsWith('IR')) key = 'IR';
      else if (cat.startsWith('S') && cat !== 'SHIP') key = 'S';
      else if (cat.startsWith('RE')) key = 'RE';

      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([category, count]) => ({
        category,
        count,
        color: getCatColor(category),
      }))
      .sort((a, b) => b.count - a.count);
  }, [departures]);

  const topDestinations = useMemo(() => {
    const map = new Map<string, number>();
    for (const dep of departures) {
      map.set(dep.to, (map.get(dep.to) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }, [departures]);

  const busiestPlatform = useMemo(() => {
    const map = new Map<string, number>();
    for (const dep of departures) {
      const pl = dep.stop.platform;
      if (pl) map.set(pl, (map.get(pl) ?? 0) + 1);
    }
    let best = '';
    let bestCount = 0;
    for (const [pl, count] of map) {
      if (count > bestCount) {
        best = pl;
        bestCount = count;
      }
    }
    return best ? { platform: best, count: bestCount } : null;
  }, [departures]);

  const total = departures.length;
  if (total === 0) return null;

  return (
    <div className={styles.insights}>
      {/* Service mix bar */}
      <div className={styles.mixCard}>
        <div className={styles.mixLabel}>Service mix</div>
        <div className={styles.mixBar}>
          {stats.map((stat) => (
            <div
              key={stat.category}
              className={styles.mixSegment}
              style={{
                width: `${(stat.count / total) * 100}%`,
                background: stat.color,
              }}
              title={`${stat.category}: ${stat.count}`}
            />
          ))}
        </div>
        <div className={styles.mixLegend}>
          {stats.map((stat) => (
            <span key={stat.category} className={styles.legendItem}>
              <span
                className={styles.legendDot}
                style={{ background: stat.color }}
              />
              {stat.category}
              <span className={styles.legendCount}>{stat.count}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Countdown */}
      <NextTrainCountdown departures={departures} />

      {/* Top destinations */}
      <div className={styles.destCard}>
        <div className={styles.destLabel}>Top destinations</div>
        {topDestinations.map(([dest, count]) => (
          <div key={dest} className={styles.destRow}>
            <span className={styles.destName}>{dest}</span>
            <span className={styles.destCount}>{count}x</span>
          </div>
        ))}
      </div>

      {/* Busiest platform */}
      {busiestPlatform && (
        <div className={styles.platCard}>
          <div className={styles.platLabel}>Busiest platform</div>
          <div className={styles.platNumber}>{busiestPlatform.platform}</div>
          <div className={styles.platCount}>
            {busiestPlatform.count} departures
          </div>
        </div>
      )}
    </div>
  );
}
