import { formatBytes } from "../utils/format";

interface SizeBadgeProps {
  bytes: number | null;
  loading?: boolean;
  truncated?: boolean;
}

export function SizeBadge({ bytes, loading = false, truncated = false }: SizeBadgeProps) {
  if (loading) {
    return <span className="size-badge loading">Calculating…</span>;
  }

  if (bytes === null || bytes === undefined) {
    return <span className="size-badge muted">—</span>;
  }

  return (
    <span className="size-badge" title={`${bytes.toLocaleString()} bytes`}>
      {formatBytes(bytes)}
      {truncated ? " +" : ""}
    </span>
  );
}
