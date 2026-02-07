import { useState, useCallback } from 'react';
import { Header } from './components/Header/Header';
import { Layout } from './components/Layout/Layout';
import { SearchForm } from './features/search/SearchForm';
import { ConnectionList } from './features/results/ConnectionList';
import { ConnectionDetails } from './features/details/ConnectionDetails';
import { RouteMap } from './features/map/RouteMap';
import { StationBoard } from './features/stationboard/StationBoard';
import { useConnections } from './hooks/useConnections';
import type { ConnectionSearchParams } from './api/transportApi';
import type { Connection, Location } from './types/api';
import styles from './App.module.scss';

function App() {
  const {
    connections,
    isLoading,
    error,
    search,
    refetch,
    hasSearched,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useConnections();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [boardStation, setBoardStation] = useState<Location | null>(null);

  const selectedConnection: Connection | null =
    selectedIndex !== null ? connections[selectedIndex] ?? null : null;

  const handleSearch = useCallback(
    (params: ConnectionSearchParams) => {
      setSelectedIndex(null);
      search(params);
    },
    [search]
  );

  const handleSelect = useCallback((index: number) => {
    setSelectedIndex((prev) => (prev === index ? null : index));
  }, []);

  const handleCloseDetails = useCallback(() => {
    setSelectedIndex(null);
  }, []);

  return (
    <>
      <Header />
      <Layout>
        <SearchForm
          onSearch={handleSearch}
          isLoading={isLoading}
          onShowDepartures={setBoardStation}
        />

        {boardStation && (
          <StationBoard
            station={boardStation}
            onClose={() => setBoardStation(null)}
          />
        )}

        <div className={styles.content}>
          <div className={styles.resultsColumn}>
            <ConnectionList
              connections={connections}
              selectedIndex={selectedIndex}
              onSelect={handleSelect}
              isLoading={isLoading}
              error={error as Error | null}
              hasSearched={hasSearched}
              onRetry={refetch}
              onLoadMore={fetchNextPage}
              hasNextPage={hasNextPage}
              isFetchingNextPage={isFetchingNextPage}
            />
          </div>

          {(hasSearched || selectedConnection) && (
            <div className={styles.detailsColumn}>
              {selectedConnection && (
                <ConnectionDetails
                  connection={selectedConnection}
                  onClose={handleCloseDetails}
                />
              )}

              <RouteMap connection={selectedConnection} />
            </div>
          )}
        </div>
      </Layout>
    </>
  );
}

export default App;
