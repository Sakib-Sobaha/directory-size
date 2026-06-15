from __future__ import annotations

import re
import subprocess
from pathlib import Path

import psutil

from app.models import DriveType, Partition
from app.security import PSEUDO_FILESYSTEMS

REAL_FILESYSTEMS = frozenset(
    {
        "ext4",
        "ext3",
        "ext2",
        "xfs",
        "btrfs",
        "ntfs",
        "ntfs-3g",
        "vfat",
        "fat",
        "fat32",
        "exfat",
        "f2fs",
        "zfs",
    }
)


_BLOCK_DEVICE_RE = re.compile(r"^/dev/(?:nvme\d+n\d+p\d+|mmcblk\d+p\d+|[a-z]+\d+|mapper/.+)$")


SKIP_MOUNT_PREFIXES = (
    "/var/snap/",
    "/snap/",
    "/etc/ssl/",
    "/var/lib/",
)


def _is_real_mount(mount_point: str, fstype: str, device: str) -> bool:
    mount_path = Path(mount_point)
    if not mount_path.is_dir():
        return False

    if any(mount_point.startswith(prefix) for prefix in SKIP_MOUNT_PREFIXES):
        return False

    if mount_point == "/" or fstype in REAL_FILESYSTEMS:
        return True

    return bool(device.startswith("/dev/") and _BLOCK_DEVICE_RE.match(device))


def _block_device_name(device: str) -> str | None:
    name = Path(device).name
    if name.startswith("nvme") and "p" in name:
        return name.rsplit("p", 1)[0]
    if name.startswith("mmcblk") and "p" in name:
        return name.rsplit("p", 1)[0]
    match = re.match(r"^([a-z]+)\d+$", name)
    if match:
        return match.group(1)
    return None


def _read_rotational_flag(block_name: str) -> int | None:
    rotational_path = Path(f"/sys/block/{block_name}/queue/rotational")
    if rotational_path.is_file():
        try:
            return int(rotational_path.read_text().strip())
        except (OSError, ValueError):
            return None
    return None


def _rotational_from_lsblk(block_name: str) -> int | None:
    try:
        result = subprocess.run(
            ["lsblk", "-d", "-n", "-o", "NAME,ROTA"],
            capture_output=True,
            text=True,
            check=False,
            timeout=5,
        )
    except (OSError, subprocess.TimeoutExpired):
        return None

    if result.returncode != 0:
        return None

    for line in result.stdout.splitlines():
        parts = line.split()
        if len(parts) >= 2 and parts[0] == block_name:
            try:
                return int(parts[1])
            except ValueError:
                return None
    return None


def detect_drive_type(device: str) -> DriveType:
    if not device or not device.startswith("/dev/"):
        return DriveType.UNKNOWN

    block_name = _block_device_name(device)
    if not block_name:
        return DriveType.UNKNOWN

    rotational = _read_rotational_flag(block_name)
    if rotational is None:
        rotational = _rotational_from_lsblk(block_name)

    if rotational == 0:
        return DriveType.SSD
    if rotational == 1:
        return DriveType.HDD
    return DriveType.UNKNOWN


def _partition_label(mount_point: str, device: str) -> str:
    mount_path = Path(mount_point)
    if mount_point == "/":
        return "Ubuntu" if mount_path.exists() else mount_point

    by_label = Path("/dev/disk/by-label")
    if by_label.is_dir():
        device_resolved = Path(device).resolve() if device else None
        for label_link in by_label.iterdir():
            try:
                if device_resolved and label_link.resolve() == device_resolved:
                    return label_link.name
            except OSError:
                continue

    name = mount_path.name
    return name if name else device or mount_point


def _partition_id(mount_point: str, device: str) -> str:
    safe_mount = mount_point.replace("/", "_").strip("_") or "root"
    safe_device = device.replace("/", "_").strip("_") if device else "unknown"
    return f"{safe_mount}:{safe_device}"


def list_partitions(*, include_pseudo: bool = False) -> list[Partition]:
    partitions: list[Partition] = []
    seen_mounts: set[str] = set()

    for disk_partition in psutil.disk_partitions(all=False):
        mount_point = disk_partition.mountpoint
        fstype = disk_partition.fstype
        device = disk_partition.device

        if not include_pseudo and fstype in PSEUDO_FILESYSTEMS:
            continue

        if not _is_real_mount(mount_point, fstype, device):
            continue

        if mount_point in seen_mounts:
            continue
        seen_mounts.add(mount_point)

        if device and not device.startswith("/dev/"):
            if not Path(mount_point).is_dir():
                continue

        try:
            usage = psutil.disk_usage(mount_point)
        except (OSError, PermissionError):
            continue

        total = usage.total
        used = usage.used
        free = usage.free
        usage_percent = round((used / total) * 100, 1) if total else 0.0

        partitions.append(
            Partition(
                id=_partition_id(mount_point, device),
                label=_partition_label(mount_point, device),
                mount_point=mount_point,
                device=device,
                fstype=fstype,
                drive_type=detect_drive_type(device),
                total_bytes=total,
                used_bytes=used,
                free_bytes=free,
                usage_percent=usage_percent,
            )
        )

    partitions.sort(key=lambda p: (p.mount_point != "/", p.mount_point))
    return partitions
