import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  File,
  FileSymlink,
  Folder,
} from "lucide-react";
import { useMemo, useState } from "react";

import { useEntries, useFolderSize } from "../hooks/useEntries";
import type { EntryFilter, FileEntry, SortField, SortOrder } from "../types";
import { formatDate } from "../utils/format";
import { SizeBadge } from "./SizeBadge";

interface ExpandableRowProps {
  entry: FileEntry;
  depth: number;
  sort: SortField;
  order: SortOrder;
  search: string;
  filter: EntryFilter;
}

function matchesFilter(entry: FileEntry, filter: EntryFilter): boolean {
  if (filter === "directories") {
    return entry.type === "directory";
  }
  if (filter === "files") {
    return entry.type !== "directory";
  }
  return true;
}

function matchesSearch(entry: FileEntry, search: string): boolean {
  if (!search.trim()) {
    return true;
  }
  return entry.name.toLowerCase().includes(search.trim().toLowerCase());
}

function EntryIcon({ entry }: { entry: FileEntry }) {
  if (entry.type === "directory") {
    return <Folder size={16} className="entry-icon directory" />;
  }
  if (entry.is_symlink) {
    return <FileSymlink size={16} className="entry-icon symlink" />;
  }
  return <File size={16} className="entry-icon file" />;
}

export function ExpandableRow({
  entry,
  depth,
  sort,
  order,
  search,
  filter,
}: ExpandableRowProps) {
  const [expanded, setExpanded] = useState(false);
  const isDirectory = entry.type === "directory" && !entry.error;
  const shouldLoadChildren = isDirectory && expanded;

  const childrenQuery = useEntries(entry.path, sort, order);
  const folderSizeQuery = useFolderSize(entry.path, isDirectory && expanded);

  const visibleChildren = useMemo(() => {
    if (!childrenQuery.data) {
      return [];
    }
    return childrenQuery.data.entries.filter(
      (child) => matchesFilter(child, filter) && matchesSearch(child, search),
    );
  }, [childrenQuery.data, filter, search]);

  const sizeBytes =
    entry.type === "directory"
      ? folderSizeQuery.data?.size_bytes ?? null
      : entry.size_bytes;

  const sizeLoading = entry.type === "directory" && folderSizeQuery.isLoading;

  return (
    <>
      <tr className={`entry-row depth-${Math.min(depth, 6)}`}>
        <td className="name-cell">
          <div className="name-cell-content" style={{ paddingLeft: `${depth * 1.25}rem` }}>
            {isDirectory ? (
              <button
                type="button"
                className="expand-button"
                onClick={() => setExpanded((value) => !value)}
                aria-expanded={expanded}
                aria-label={expanded ? `Collapse ${entry.name}` : `Expand ${entry.name}`}
              >
                {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
              </button>
            ) : (
              <span className="expand-spacer" />
            )}
            <EntryIcon entry={entry} />
            <span className="entry-name" title={entry.path}>
              {entry.name}
            </span>
            {entry.is_symlink && entry.link_target ? (
              <span className="symlink-target" title={entry.link_target}>
                → {entry.link_target}
              </span>
            ) : null}
            {entry.error ? (
              <span className="entry-error" title={entry.error}>
                <AlertCircle size={14} />
                {entry.error === "permission_denied" ? "Permission denied" : entry.error}
              </span>
            ) : null}
          </div>
        </td>
        <td>
          <SizeBadge
            bytes={sizeBytes}
            loading={sizeLoading}
            truncated={folderSizeQuery.data?.truncated}
          />
        </td>
        <td>{formatDate(entry.modified_at)}</td>
        <td title="Creation time may fall back to metadata change time on Linux.">
          {formatDate(entry.created_at)}
        </td>
        <td className="mono">{entry.permissions ?? "—"}</td>
        <td>{entry.owner ?? "—"}</td>
      </tr>

      {shouldLoadChildren && childrenQuery.isLoading ? (
        <tr className="skeleton-row">
          <td colSpan={6}>Loading {entry.name}…</td>
        </tr>
      ) : null}

      {shouldLoadChildren && childrenQuery.isError ? (
        <tr className="error-row">
          <td colSpan={6}>Failed to load contents of {entry.name}.</td>
        </tr>
      ) : null}

      {shouldLoadChildren && !childrenQuery.isLoading && visibleChildren.length === 0 ? (
        <tr className="empty-row">
          <td colSpan={6}>No matching entries in {entry.name}.</td>
        </tr>
      ) : null}

      {shouldLoadChildren
        ? visibleChildren.map((child) => (
            <ExpandableRow
              key={child.path}
              entry={child}
              depth={depth + 1}
              sort={sort}
              order={order}
              search={search}
              filter={filter}
            />
          ))
        : null}
    </>
  );
}
