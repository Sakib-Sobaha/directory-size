import { RefreshCw, Search } from "lucide-react";

import type { EntryFilter, SortField, SortOrder } from "../types";

interface SortFilterBarProps {
  search: string;
  sort: SortField;
  order: SortOrder;
  filter: EntryFilter;
  onSearchChange: (value: string) => void;
  onSortChange: (sort: SortField) => void;
  onOrderChange: (order: SortOrder) => void;
  onFilterChange: (filter: EntryFilter) => void;
  onRefresh: () => void;
  refreshing?: boolean;
}

const SORT_OPTIONS: { value: SortField; label: string }[] = [
  { value: "name", label: "Name" },
  { value: "size", label: "Size" },
  { value: "modified", label: "Last modified" },
  { value: "created", label: "Created" },
];

export function SortFilterBar({
  search,
  sort,
  order,
  filter,
  onSearchChange,
  onSortChange,
  onOrderChange,
  onFilterChange,
  onRefresh,
  refreshing = false,
}: SortFilterBarProps) {
  return (
    <div className="sort-filter-bar">
      <label className="search-field">
        <Search size={16} />
        <input
          type="search"
          placeholder="Filter by name…"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </label>

      <label className="control-field">
        <span>Sort by</span>
        <select value={sort} onChange={(event) => onSortChange(event.target.value as SortField)}>
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="control-field">
        <span>Order</span>
        <select value={order} onChange={(event) => onOrderChange(event.target.value as SortOrder)}>
          <option value="asc">Ascending</option>
          <option value="desc">Descending</option>
        </select>
      </label>

      <label className="control-field">
        <span>Show</span>
        <select
          value={filter}
          onChange={(event) => onFilterChange(event.target.value as EntryFilter)}
        >
          <option value="all">All entries</option>
          <option value="directories">Directories only</option>
          <option value="files">Files only</option>
        </select>
      </label>

      <button
        type="button"
        className="icon-button"
        onClick={onRefresh}
        disabled={refreshing}
        aria-label="Refresh"
      >
        <RefreshCw size={16} className={refreshing ? "spinning" : undefined} />
      </button>
    </div>
  );
}
