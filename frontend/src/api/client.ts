import type {
  EntriesResponse,
  EntryFilter,
  FolderSizeResponse,
  Partition,
  SortField,
  SortOrder,
} from "../types";

class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    let detail = response.statusText;
    try {
      const body = (await response.json()) as { detail?: string };
      if (body.detail) {
        detail = body.detail;
      }
    } catch {
      // ignore JSON parse errors
    }
    throw new ApiError(detail, response.status);
  }
  return response.json() as Promise<T>;
}

export function fetchPartitions(): Promise<Partition[]> {
  return request<Partition[]>("/api/partitions");
}

export function fetchEntries(
  path: string,
  sort: SortField,
  order: SortOrder,
): Promise<EntriesResponse> {
  const params = new URLSearchParams({
    path,
    sort,
    order,
  });
  return request<EntriesResponse>(`/api/entries?${params.toString()}`);
}

export function fetchFolderSize(path: string): Promise<FolderSizeResponse> {
  const params = new URLSearchParams({ path });
  return request<FolderSizeResponse>(`/api/folder-size?${params.toString()}`);
}

export function fetchHealth(): Promise<{ status: "ok" }> {
  return request<{ status: "ok" }>("/api/health");
}

export type { EntryFilter };
export { ApiError };
