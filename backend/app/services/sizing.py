from __future__ import annotations

import os
import time
from dataclasses import dataclass
from pathlib import Path
from threading import Lock

DEFAULT_TIMEOUT_SECONDS = 30.0
CACHE_TTL_SECONDS = 60.0


@dataclass
class FolderSizeResult:
    path: str
    size_bytes: int
    file_count: int
    folder_count: int
    duration_ms: int
    truncated: bool = False


@dataclass
class _CacheEntry:
    mtime: float
    size_bytes: int
    file_count: int
    folder_count: int
    truncated: bool
    expires_at: float


_cache: dict[str, _CacheEntry] = {}
_cache_lock = Lock()


def _directory_mtime(path: Path) -> float:
    try:
        return path.stat().st_mtime
    except OSError:
        return 0.0


def _get_cached(path: Path) -> FolderSizeResult | None:
    key = str(path)
    mtime = _directory_mtime(path)
    now = time.monotonic()

    with _cache_lock:
        cached = _cache.get(key)
        if not cached:
            return None
        if cached.mtime != mtime or cached.expires_at <= now:
            _cache.pop(key, None)
            return None
        return FolderSizeResult(
            path=key,
            size_bytes=cached.size_bytes,
            file_count=cached.file_count,
            folder_count=cached.folder_count,
            duration_ms=0,
            truncated=cached.truncated,
        )


def _set_cache(path: Path, result: FolderSizeResult) -> None:
    key = str(path)
    with _cache_lock:
        _cache[key] = _CacheEntry(
            mtime=_directory_mtime(path),
            size_bytes=result.size_bytes,
            file_count=result.file_count,
            folder_count=result.folder_count,
            truncated=result.truncated,
            expires_at=time.monotonic() + CACHE_TTL_SECONDS,
        )


def compute_folder_size(
    directory: Path,
    *,
    timeout_seconds: float = DEFAULT_TIMEOUT_SECONDS,
) -> FolderSizeResult:
    cached = _get_cached(directory)
    if cached:
        return cached

    start = time.perf_counter()
    deadline = start + timeout_seconds

    size_bytes = 0
    file_count = 0
    folder_count = 0
    truncated = False

    stack: list[Path] = [directory]
    while stack:
        if time.perf_counter() >= deadline:
            truncated = True
            break

        current = stack.pop()
        try:
            with os.scandir(current) as scanner:
                for entry in scanner:
                    if time.perf_counter() >= deadline:
                        truncated = True
                        break

                    try:
                        if entry.is_symlink():
                            continue
                        if entry.is_dir(follow_symlinks=False):
                            folder_count += 1
                            stack.append(Path(entry.path))
                            continue
                        if entry.is_file(follow_symlinks=False):
                            file_count += 1
                            size_bytes += entry.stat(follow_symlinks=False).st_size
                    except (OSError, PermissionError):
                        continue
        except (OSError, PermissionError):
            continue

        if truncated:
            break

    duration_ms = int((time.perf_counter() - start) * 1000)
    result = FolderSizeResult(
        path=str(directory),
        size_bytes=size_bytes,
        file_count=file_count,
        folder_count=folder_count,
        duration_ms=duration_ms,
        truncated=truncated,
    )
    _set_cache(directory, result)
    return result
