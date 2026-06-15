from __future__ import annotations

import os
import stat
from datetime import datetime, timezone
from pathlib import Path

import grp
import pwd

from app.models import EntryType, FileEntry, SortField, SortOrder


def _mode_to_permissions(mode: int, entry_type: EntryType) -> str:
    filemode = stat.filemode(mode)
    if filemode:
        return filemode

    type_char = {
        EntryType.DIRECTORY: "d",
        EntryType.SYMLINK: "l",
        EntryType.FILE: "-",
        EntryType.OTHER: "?",
    }[entry_type]
    return type_char + "?rwx?rwx?rwx"


def _lookup_owner(uid: int) -> str | None:
    try:
        return pwd.getpwuid(uid).pw_name
    except KeyError:
        return str(uid)


def _lookup_group(gid: int) -> str | None:
    try:
        return grp.getgrgid(gid).gr_name
    except KeyError:
        return str(gid)


def _entry_type(path: Path, mode: int) -> EntryType:
    if path.is_symlink():
        return EntryType.SYMLINK
    if stat.S_ISDIR(mode):
        return EntryType.DIRECTORY
    if stat.S_ISREG(mode):
        return EntryType.FILE
    return EntryType.OTHER


def _created_at(st: os.stat_result) -> datetime:
    birth = getattr(st, "st_birthtime", None)
    timestamp = birth if birth is not None else st.st_ctime
    return datetime.fromtimestamp(timestamp, tz=timezone.utc)


def _modified_at(st: os.stat_result) -> datetime:
    return datetime.fromtimestamp(st.st_mtime, tz=timezone.utc)


def _build_entry(path: Path) -> FileEntry:
    name = path.name
    try:
        st = path.lstat()
    except PermissionError:
        return FileEntry(
            name=name,
            path=str(path),
            type=EntryType.OTHER,
            error="permission_denied",
        )
    except OSError as exc:
        return FileEntry(
            name=name,
            path=str(path),
            type=EntryType.OTHER,
            error=str(exc),
        )

    entry_type = _entry_type(path, st.st_mode)
    is_symlink = path.is_symlink()
    link_target = os.readlink(path) if is_symlink else None

    size_bytes: int | None
    if entry_type == EntryType.DIRECTORY:
        size_bytes = None
    else:
        size_bytes = st.st_size

    return FileEntry(
        name=name,
        path=str(path),
        type=entry_type,
        size_bytes=size_bytes,
        permissions=_mode_to_permissions(st.st_mode, entry_type),
        owner=_lookup_owner(st.st_uid),
        group=_lookup_group(st.st_gid),
        modified_at=_modified_at(st),
        created_at=_created_at(st),
        is_symlink=is_symlink,
        link_target=link_target,
        inode=st.st_ino,
    )


def list_directory(directory: Path) -> list[FileEntry]:
    entries: list[FileEntry] = []
    try:
        with os.scandir(directory) as scanner:
            for entry in scanner:
                entries.append(_build_entry(Path(entry.path)))
    except PermissionError as exc:
        raise PermissionError(str(exc)) from exc
    return entries


def _sort_key(entry: FileEntry, sort: SortField):
    if sort == SortField.NAME:
        return entry.name.lower()
    if sort == SortField.SIZE:
        if entry.size_bytes is None:
            return float("inf")
        return entry.size_bytes
    if sort == SortField.MODIFIED:
        return entry.modified_at or datetime.min.replace(tzinfo=timezone.utc)
    if sort == SortField.CREATED:
        return entry.created_at or datetime.min.replace(tzinfo=timezone.utc)
    return entry.name.lower()


def sort_entries(
    entries: list[FileEntry],
    sort: SortField,
    order: SortOrder,
) -> list[FileEntry]:
    reverse = order == SortOrder.DESC

    if sort == SortField.SIZE:
        directories = [e for e in entries if e.type == EntryType.DIRECTORY]
        files_and_other = [e for e in entries if e.type != EntryType.DIRECTORY]
        directories.sort(key=lambda e: _sort_key(e, sort), reverse=reverse)
        files_and_other.sort(key=lambda e: _sort_key(e, sort), reverse=reverse)
        if reverse:
            return files_and_other + directories
        return directories + files_and_other

    return sorted(entries, key=lambda e: _sort_key(e, sort), reverse=reverse)
