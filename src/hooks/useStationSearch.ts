import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { searchStations } from '../api/transportApi';
import type { Location } from '../types/api';

/**
 * Debounced station search hook.
 * - Debounces input by 300ms
 * - Only fires query when input >= 2 characters
 * - Caches results for 5 minutes via TanStack Query
 */
export function useStationSearch() {
  const [inputValue, setInputValue] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);

    if (inputValue.length < 2) {
      setDebouncedQuery('');
      return;
    }

    timerRef.current = setTimeout(() => {
      setDebouncedQuery(inputValue);
    }, 300);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [inputValue]);

  const { data, isLoading, error } = useQuery({
    queryKey: ['stations', debouncedQuery],
    queryFn: () => searchStations(debouncedQuery),
    enabled: debouncedQuery.length >= 2,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
  });

  const stations: Location[] = data?.stations ?? [];

  return {
    inputValue,
    setInputValue,
    stations,
    isLoading: isLoading && debouncedQuery.length >= 2,
    error,
  };
}
