import { useQuery } from "@tanstack/react-query";

import { fetchEntries, fetchFolderSize } from "../api/client";
import type { SortField, SortOrder } from "../types";

export function useEntries(path: string, sort: SortField, order: SortOrder) {
  return useQuery({
    queryKey: ["entries", path, sort, order],
    queryFn: () => fetchEntries(path, sort, order),
    enabled: Boolean(path),
  });
}

export function useFolderSize(path: string, enabled: boolean) {
  return useQuery({
    queryKey: ["folder-size", path],
    queryFn: () => fetchFolderSize(path),
    enabled,
    staleTime: 60_000,
  });
}
