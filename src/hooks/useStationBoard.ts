import { useInfiniteQuery } from '@tanstack/react-query';
import { useMemo, useCallback } from 'react';
import { fetchStationboard } from '../api/transportApi';
import type { StationboardEntry } from '../types/api';

const PAGE_SIZE = 15;

/**
 * Live station departure board hook with infinite scroll.
 * Loads 15 departures at a time. Call `fetchMore()` to load more.
 * Auto-refreshes the first page every 30 seconds.
 */
export function useStationBoard(stationId: string | null) {
  const {
    data,
    isLoading,
    error,
    dataUpdatedAt,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['stationboard', stationId],
    queryFn: async ({ pageParam }) => {
      return fetchStationboard(stationId!, PAGE_SIZE, pageParam ?? undefined);
    },
    enabled: stationId !== null,
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => {
      // Use the last departure's time as the cursor for the next page
      const board = lastPage.stationboard;
      if (board.length < PAGE_SIZE) return undefined; // no more
      const lastEntry = board[board.length - 1];
      const dep = lastEntry.stop.departure;
      if (!dep) return undefined;
      // Format: "YYYY-MM-DD HH:mm"
      const d = new Date(dep);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const hh = String(d.getHours()).padStart(2, '0');
      const mi = String(d.getMinutes()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd} ${hh}:${mi}`;
    },
    refetchInterval: 30_000,
    staleTime: 15_000,
    retry: 2,
  });

  // Flatten all pages and deduplicate by name+departure time
  const departures: StationboardEntry[] = useMemo(() => {
    if (!data?.pages) return [];
    const seen = new Set<string>();
    const all: StationboardEntry[] = [];
    for (const page of data.pages) {
      for (const entry of page.stationboard) {
        const key = `${entry.name}-${entry.stop.departure}-${entry.to}`;
        if (!seen.has(key)) {
          seen.add(key);
          all.push(entry);
        }
      }
    }
    return all;
  }, [data]);

  const fetchMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  return {
    station: data?.pages[0]?.station ?? null,
    departures,
    isLoading: isLoading && stationId !== null,
    error,
    lastUpdated: dataUpdatedAt ? new Date(dataUpdatedAt) : null,
    fetchMore,
    hasMore: hasNextPage ?? true,
    isFetchingMore: isFetchingNextPage,
  };
}
