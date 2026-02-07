import { useState, useRef, useCallback, useEffect } from 'react';
import type { KeyboardEvent } from 'react';
import { useStationSearch } from '../../hooks/useStationSearch';
import type { Location } from '../../types/api';
import styles from './StationAutocomplete.module.scss';

interface StationAutocompleteProps {
  label: string;
  placeholder?: string;
  value: Location | null;
  onChange: (station: Location | null) => void;
  id: string;
}

export function StationAutocomplete({
  label,
  placeholder = 'Search station...',
  value,
  onChange,
  id,
}: StationAutocompleteProps) {
  const { inputValue, setInputValue, stations, isLoading } = useStationSearch();
  const [isOpen, setIsOpen] = useState(false);
  const [highlightIndex, setHighlightIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Display selected station name or the typed input
  const displayValue = value ? value.name : inputValue;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);
    setIsOpen(true);
    setHighlightIndex(-1);
    if (value) onChange(null); // clear selection when typing
  };

  const handleSelect = useCallback(
    (station: Location) => {
      onChange(station);
      setInputValue(station.name);
      setIsOpen(false);
      setHighlightIndex(-1);
    },
    [onChange, setInputValue]
  );

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || stations.length === 0) {
      if (e.key === 'ArrowDown' && stations.length > 0) {
        setIsOpen(true);
        setHighlightIndex(0);
        e.preventDefault();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightIndex((prev) =>
          prev < stations.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightIndex((prev) =>
          prev > 0 ? prev - 1 : stations.length - 1
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightIndex >= 0 && highlightIndex < stations.length) {
          handleSelect(stations[highlightIndex]);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        setHighlightIndex(-1);
        break;
    }
  };

  // Scroll highlighted item into view
  useEffect(() => {
    if (highlightIndex >= 0 && listRef.current) {
      const items = listRef.current.querySelectorAll('[role="option"]');
      items[highlightIndex]?.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightIndex]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const listboxId = `${id}-listbox`;
  const showDropdown = isOpen && (stations.length > 0 || isLoading);

  return (
    <div className={styles.wrapper} ref={wrapperRef}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <div className={styles.inputWrapper}>
        <input
          ref={inputRef}
          id={id}
          type="text"
          className={styles.input}
          value={displayValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            if (stations.length > 0 && !value) setIsOpen(true);
          }}
          placeholder={placeholder}
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls={listboxId}
          aria-activedescendant={
            highlightIndex >= 0 ? `${id}-option-${highlightIndex}` : undefined
          }
          aria-autocomplete="list"
          autoComplete="off"
        />
        {value && (
          <button
            type="button"
            className={styles.clearBtn}
            onClick={() => {
              onChange(null);
              setInputValue('');
              inputRef.current?.focus();
            }}
            aria-label={`Clear ${label}`}
          >
            &times;
          </button>
        )}
      </div>

      {showDropdown && (
        <ul
          ref={listRef}
          id={listboxId}
          className={styles.dropdown}
          role="listbox"
          aria-label={`${label} suggestions`}
        >
          {isLoading ? (
            <li className={styles.loading}>Searching stations...</li>
          ) : (
            stations.map((station, index) => (
              <li
                key={station.id ?? `${station.name}-${index}`}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={highlightIndex === index}
                className={`${styles.option} ${
                  highlightIndex === index ? styles.highlighted : ''
                }`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  handleSelect(station);
                }}
                onMouseEnter={() => setHighlightIndex(index)}
              >
                <span className={styles.stationIcon} aria-hidden="true">
                  ●
                </span>
                <span className={styles.stationName}>{station.name}</span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
