from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Literal

from pydantic import BaseModel, Field


class DriveType(str, Enum):
    SSD = "ssd"
    HDD = "hdd"
    UNKNOWN = "unknown"


class EntryType(str, Enum):
    FILE = "file"
    DIRECTORY = "directory"
    SYMLINK = "symlink"
    OTHER = "other"


class SortField(str, Enum):
    NAME = "name"
    SIZE = "size"
    MODIFIED = "modified"
    CREATED = "created"


class SortOrder(str, Enum):
    ASC = "asc"
    DESC = "desc"


class HealthResponse(BaseModel):
    status: Literal["ok"] = "ok"


class Partition(BaseModel):
    id: str
    label: str
    mount_point: str
    device: str
    fstype: str
    drive_type: DriveType
    total_bytes: int
    used_bytes: int
    free_bytes: int
    usage_percent: float = Field(ge=0, le=100)


class FileEntry(BaseModel):
    name: str
    path: str
    type: EntryType
    size_bytes: int | None = None
    permissions: str | None = None
    owner: str | None = None
    group: str | None = None
    modified_at: datetime | None = None
    created_at: datetime | None = None
    is_symlink: bool = False
    link_target: str | None = None
    inode: int | None = None
    error: str | None = None


class EntriesResponse(BaseModel):
    path: str
    entries: list[FileEntry]
    sort: SortField
    order: SortOrder


class FolderSizeResponse(BaseModel):
    path: str
    size_bytes: int
    file_count: int
    folder_count: int
    duration_ms: int
    truncated: bool = False
