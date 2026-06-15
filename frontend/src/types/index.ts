export type DriveType = "ssd" | "hdd" | "unknown";
export type EntryType = "file" | "directory" | "symlink" | "other";
export type SortField = "name" | "size" | "modified" | "created";
export type SortOrder = "asc" | "desc";
export type EntryFilter = "all" | "directories" | "files";

export interface Partition {
  id: string;
  label: string;
  mount_point: string;
  device: string;
  fstype: string;
  drive_type: DriveType;
  total_bytes: number;
  used_bytes: number;
  free_bytes: number;
  usage_percent: number;
}

export interface FileEntry {
  name: string;
  path: string;
  type: EntryType;
  size_bytes: number | null;
  permissions: string | null;
  owner: string | null;
  group: string | null;
  modified_at: string | null;
  created_at: string | null;
  is_symlink: boolean;
  link_target: string | null;
  inode: number | null;
  error: string | null;
}

export interface EntriesResponse {
  path: string;
  entries: FileEntry[];
  sort: SortField;
  order: SortOrder;
}

export interface FolderSizeResponse {
  path: string;
  size_bytes: number;
  file_count: number;
  folder_count: number;
  duration_ms: number;
  truncated: boolean;
}

export interface SortPreferences {
  sort: SortField;
  order: SortOrder;
  filter: EntryFilter;
}
