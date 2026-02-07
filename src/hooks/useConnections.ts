import { useState, useMemo } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { searchConnections, type ConnectionSearchParams } from '../api/transportApi';
import type { Connection, ConnectionsResponse } from '../types/api';

const MAX_PAGE = 3; // transport.opendata.ch supports pages 0-3

/**
 * Connection search hook with infinite scroll pagination.
 * Triggered by calling `search()` with parameters.
 * Call `fetchNextPage()` to load 6 more connections.
 */
export function useConnections() {
  const [searchParams, setSearchParams] = useState<ConnectionSearchParams | null>(null);

  const {
    data,
    isLoading,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery<ConnectionsResponse>({
    queryKey: ['connections', searchParams],
    queryFn: ({ pageParam }) =>
      searchConnections({ ...searchParams!, page: pageParam as number }),
    initialPageParam: 0,
    getNextPageParam: (_lastPage, _allPages, lastPageParam) => {
      const nextPage = (lastPageParam as number) + 1;
      return nextPage <= MAX_PAGE ? nextPage : undefined;
    },
    enabled: searchParams !== null,
    staleTime: 2 * 60 * 1000,
    retry: 2,
  });

  const connections: Connection[] = useMemo(
    () => data?.pages.flatMap((page) => page.connections) ?? [],
    [data]
  );

  const search = (params: ConnectionSearchParams) => {
    setSearchParams(params);
  };

  return {
    connections,
    isLoading,
    error,
    search,
    refetch,
    hasSearched: searchParams !== null,
    fetchNextPage,
    hasNextPage: hasNextPage ?? false,
    isFetchingNextPage,
  };
}
