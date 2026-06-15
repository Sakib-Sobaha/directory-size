import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useEntries } from "../hooks/useEntries";
import type { EntryFilter, Partition, SortField, SortOrder } from "../types";
import { Breadcrumbs } from "./Breadcrumbs";
import { ExpandableRow } from "./ExpandableRow";
import { SortFilterBar } from "./SortFilterBar";

interface DirectoryTableProps {
  partition: Partition;
  sort: SortField;
  order: SortOrder;
  filter: EntryFilter;
  onSortChange: (sort: SortField) => void;
  onOrderChange: (order: SortOrder) => void;
  onFilterChange: (filter: EntryFilter) => void;
  onHome: () => void;
}

function matchesFilter(entry: { type: string }, filter: EntryFilter): boolean {
  if (filter === "directories") {
    return entry.type === "directory";
  }
  if (filter === "files") {
    return entry.type !== "directory";
  }
  return true;
}

export function DirectoryTable({
  partition,
  sort,
  order,
  filter,
  onSortChange,
  onOrderChange,
  onFilterChange,
  onHome,
}: DirectoryTableProps) {
  const [currentPath, setCurrentPath] = useState(partition.mount_point);
  const [search, setSearch] = useState("");
  const queryClient = useQueryClient();

  const entriesQuery = useEntries(currentPath, sort, order);

  const visibleEntries = useMemo(() => {
    if (!entriesQuery.data) {
      return [];
    }
    const normalizedSearch = search.trim().toLowerCase();
    return entriesQuery.data.entries.filter((entry) => {
      if (!matchesFilter(entry, filter)) {
        return false;
      }
      if (!normalizedSearch) {
        return true;
      }
      return entry.name.toLowerCase().includes(normalizedSearch);
    });
  }, [entriesQuery.data, filter, search]);

  const handleRefresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["entries", currentPath] });
    void queryClient.invalidateQueries({ queryKey: ["folder-size"] });
  };

  return (
    <section className="explorer-panel">
      <header className="explorer-header">
        <div>
          <h1>{partition.label}</h1>
          <p className="explorer-subtitle">
            {partition.device} · {partition.mount_point}
          </p>
        </div>
        <span className={`drive-badge drive-badge-${partition.drive_type}`}>
          {partition.drive_type.toUpperCase()}
        </span>
      </header>

      <Breadcrumbs path={currentPath} onNavigate={setCurrentPath} onHome={onHome} />

      <SortFilterBar
        search={search}
        sort={sort}
        order={order}
        filter={filter}
        onSearchChange={setSearch}
        onSortChange={onSortChange}
        onOrderChange={onOrderChange}
        onFilterChange={onFilterChange}
        onRefresh={handleRefresh}
        refreshing={entriesQuery.isFetching}
      />

      {entriesQuery.isLoading ? (
        <div className="state-card">Loading directory listing…</div>
      ) : null}

      {entriesQuery.isError ? (
        <div className="state-card error">
          Could not read <code>{currentPath}</code>. The backend may not have permission for this
          path.
        </div>
      ) : null}

      {entriesQuery.data ? (
        <div className="table-shell">
          <table className="directory-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Size</th>
                <th>Modified</th>
                <th>Created</th>
                <th>Permissions</th>
                <th>Owner</th>
              </tr>
            </thead>
            <tbody>
              {visibleEntries.length === 0 ? (
                <tr className="empty-row">
                  <td colSpan={6}>No entries match the current filter.</td>
                </tr>
              ) : (
                visibleEntries.map((entry) => (
                  <ExpandableRow
                    key={entry.path}
                    entry={entry}
                    depth={0}
                    sort={sort}
                    order={order}
                    search={search}
                    filter={filter}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
