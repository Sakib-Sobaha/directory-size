from __future__ import annotations

import os
from pathlib import Path

import psutil

PSEUDO_FILESYSTEMS = frozenset(
    {
        "tmpfs",
        "devtmpfs",
        "squashfs",
        "overlay",
        "proc",
        "sysfs",
        "devpts",
        "securityfs",
        "cgroup",
        "cgroup2",
        "pstore",
        "bpf",
        "tracefs",
        "debugfs",
        "hugetlbfs",
        "mqueue",
        "configfs",
        "fusectl",
        "binfmt_misc",
    }
)


def get_mount_roots(*, include_pseudo: bool = False) -> list[Path]:
    roots: list[Path] = []
    for partition in psutil.disk_partitions(all=False):
        if not include_pseudo and partition.fstype in PSEUDO_FILESYSTEMS:
            continue
        try:
            roots.append(Path(partition.mountpoint).resolve())
        except OSError:
            continue
    return sorted(set(roots), key=lambda p: len(str(p)), reverse=True)


def _is_under_root(path: Path, root: Path) -> bool:
    try:
        path.relative_to(root)
        return True
    except ValueError:
        return False


def validate_path(raw_path: str, *, include_pseudo: bool = False) -> Path:
    if not raw_path or not raw_path.startswith("/"):
        raise ValueError("Path must be an absolute path")

    requested = Path(raw_path)
    resolved = requested.resolve()

    if not resolved.exists():
        raise FileNotFoundError(f"Path does not exist: {raw_path}")

    roots = get_mount_roots(include_pseudo=include_pseudo)
    if not roots:
        raise PermissionError("No accessible mount points found")

    for root in roots:
        if _is_under_root(resolved, root):
            return resolved

    raise PermissionError(f"Access denied: {raw_path}")


def validate_directory(raw_path: str, *, include_pseudo: bool = False) -> Path:
    path = validate_path(raw_path, include_pseudo=include_pseudo)
    if not path.is_dir():
        raise NotADirectoryError(f"Not a directory: {raw_path}")
    if path.is_symlink():
        target = os.readlink(path)
        target_path = (path.parent / target).resolve()
        validate_path(str(target_path), include_pseudo=include_pseudo)
    return path
