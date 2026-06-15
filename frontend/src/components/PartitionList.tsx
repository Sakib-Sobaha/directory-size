import { HardDrive } from "lucide-react";

import type { Partition } from "../types";
import { formatAvailability, formatBytes } from "../utils/format";

interface PartitionListProps {
  partitions: Partition[];
  onSelect: (partition: Partition) => void;
}

function driveTypeLabel(driveType: Partition["drive_type"]): string {
  if (driveType === "ssd") {
    return "SSD";
  }
  if (driveType === "hdd") {
    return "HDD";
  }
  return "Unknown";
}

export function PartitionList({ partitions, onSelect }: PartitionListProps) {
  return (
    <section className="partition-panel">
      <header className="panel-header">
        <h1>On This Device</h1>
        <p>Browse local partitions and inspect file sizes, dates, and permissions.</p>
      </header>

      <div className="partition-list">
        {partitions.map((partition) => {
          const availableBytes = partition.total_bytes - partition.used_bytes;

          return (
            <button
              key={partition.id}
              type="button"
              className="partition-row"
              onClick={() => onSelect(partition)}
            >
              <div className="partition-main">
                <div className="partition-icon">
                  <HardDrive size={18} />
                </div>
                <div className="partition-copy">
                  <div className="partition-title-row">
                    <span className="partition-label">{partition.label}</span>
                    <span className={`drive-badge drive-badge-${partition.drive_type}`}>
                      {driveTypeLabel(partition.drive_type)}
                    </span>
                  </div>
                  <div className="partition-usage-text">
                    {formatAvailability(partition.used_bytes, partition.total_bytes)}
                  </div>
                  <div className="usage-bar" aria-hidden="true">
                    <span
                      className="usage-bar-fill"
                      style={{ width: `${partition.usage_percent}%` }}
                    />
                  </div>
                  <div className="partition-meta">
                    <span>{formatBytes(availableBytes)} free</span>
                    <span>{partition.fstype}</span>
                  </div>
                </div>
              </div>
              <div className="partition-path">
                <div>{partition.mount_point}</div>
                <div className="partition-device">{partition.device}</div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
