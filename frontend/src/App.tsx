import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

import { DirectoryTable } from "./components/DirectoryTable";
import { PartitionList } from "./components/PartitionList";
import { useSortPreferences } from "./hooks/useSortPreferences";
import { usePartitions } from "./hooks/usePartitions";
import type { Partition } from "./types";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function AppContent() {
  const partitionsQuery = usePartitions();
  const { preferences, setSort, setOrder, setFilter } = useSortPreferences();
  const [selectedPartition, setSelectedPartition] = useState<Partition | null>(null);

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="brand">
          <span className="brand-mark">PS</span>
          <div>
            <strong>Path Size Explorer</strong>
            <p>Local Linux disk browser</p>
          </div>
        </div>
      </aside>

      <main className="app-main">
        {partitionsQuery.isLoading ? (
          <div className="state-card">Loading partitions…</div>
        ) : null}

        {partitionsQuery.isError ? (
          <div className="state-card error">
            Unable to reach the backend. Start it with{" "}
            <code>uvicorn app.main:app --reload --host 127.0.0.1 --port 8000</code>.
          </div>
        ) : null}

        {partitionsQuery.data && !selectedPartition ? (
          <PartitionList
            partitions={partitionsQuery.data}
            onSelect={setSelectedPartition}
          />
        ) : null}

        {selectedPartition ? (
          <DirectoryTable
            partition={selectedPartition}
            sort={preferences.sort}
            order={preferences.order}
            filter={preferences.filter}
            onSortChange={setSort}
            onOrderChange={setOrder}
            onFilterChange={setFilter}
            onHome={() => setSelectedPartition(null)}
          />
        ) : null}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppContent />
    </QueryClientProvider>
  );
}
