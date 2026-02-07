import { useState, useCallback } from 'react';
import { format } from 'date-fns';
import { StationAutocomplete } from './StationAutocomplete';
import type { Location } from '../../types/api';
import type { ConnectionSearchParams } from '../../api/transportApi';
import styles from './SearchForm.module.scss';

interface SearchFormProps {
  onSearch: (params: ConnectionSearchParams) => void;
  isLoading: boolean;
  onShowDepartures?: (station: Location) => void;
}

export function SearchForm({ onSearch, isLoading, onShowDepartures }: SearchFormProps) {
  const [from, setFrom] = useState<Location | null>(null);
  const [to, setTo] = useState<Location | null>(null);
  const [datetime, setDatetime] = useState(
    format(new Date(), "yyyy-MM-dd'T'HH:mm")
  );

  const canSearch = from !== null && to !== null && !isLoading;

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!from || !to) return;

      const [date, time] = datetime.split('T');
      onSearch({
        from: from.id ?? from.name,
        to: to.id ?? to.name,
        date,
        time,
        limit: 6,
      });
    },
    [from, to, datetime, onSearch]
  );

  const handleSwap = () => {
    const temp = from;
    setFrom(to);
    setTo(temp);
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.stationsRow}>
        <StationAutocomplete
          id="station-from"
          label="From"
          placeholder="Departure station"
          value={from}
          onChange={setFrom}
        />

        <button
          type="button"
          className={styles.swapBtn}
          onClick={handleSwap}
          aria-label="Swap departure and destination"
          title="Swap stations"
        >
          ⇄
        </button>

        <StationAutocomplete
          id="station-to"
          label="To"
          placeholder="Destination station"
          value={to}
          onChange={setTo}
        />
      </div>

      <div className={styles.bottomRow}>
        <div className={styles.datetimeWrapper}>
          <label htmlFor="datetime" className={styles.datetimeLabel}>
            Date &amp; Time
          </label>
          <input
            id="datetime"
            type="datetime-local"
            className={styles.datetimeInput}
            value={datetime}
            onChange={(e) => setDatetime(e.target.value)}
          />
        </div>

        <button
          type="submit"
          className={styles.searchBtn}
          disabled={!canSearch}
        >
          {isLoading ? (
            <span className={styles.spinner} aria-hidden="true" />
          ) : (
            <span className={styles.searchIcon} aria-hidden="true">
              ⌕
            </span>
          )}
          {isLoading ? 'Searching...' : 'Search connections'}
        </button>
      </div>

      {from && onShowDepartures && (
        <div className={styles.quickActions}>
          <button
            type="button"
            className={styles.departureBtn}
            onClick={() => onShowDepartures(from)}
          >
            <span className={styles.departurePulse} aria-hidden="true" />
            Live departures from {from.name}
          </button>
        </div>
      )}
    </form>
  );
}
