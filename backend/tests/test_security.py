import pytest

from app.security import validate_directory, validate_path


def test_validate_path_rejects_relative(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    with pytest.raises(ValueError):
        validate_path("relative/path")


def test_validate_directory_requires_directory(tmp_path, monkeypatch):
    file_path = tmp_path / "file.txt"
    file_path.write_text("hello")

    roots = [tmp_path.resolve()]
    monkeypatch.setattr("app.security.get_mount_roots", lambda **kwargs: roots)

    with pytest.raises(NotADirectoryError):
        validate_directory(str(file_path))


def test_validate_path_allows_file_under_mount(tmp_path, monkeypatch):
    roots = [tmp_path.resolve()]
    monkeypatch.setattr("app.security.get_mount_roots", lambda **kwargs: roots)

    file_path = tmp_path / "file.txt"
    file_path.write_text("hello")

    resolved = validate_path(str(file_path))
    assert resolved == file_path.resolve()


def test_sort_entries_by_name():
    from datetime import datetime, timezone

    from app.models import EntryType, FileEntry, SortField, SortOrder
    from app.services.scanner import sort_entries

    entries = [
        FileEntry(name="beta", path="/beta", type=EntryType.FILE),
        FileEntry(name="Alpha", path="/alpha", type=EntryType.FILE),
    ]

    sorted_entries = sort_entries(entries, SortField.NAME, SortOrder.ASC)
    assert [entry.name for entry in sorted_entries] == ["Alpha", "beta"]


def test_detect_drive_type_unknown_for_invalid_device():
    from app.models import DriveType
    from app.services.partitions import detect_drive_type

    assert detect_drive_type("") == DriveType.UNKNOWN
    assert detect_drive_type("/not-a-device") == DriveType.UNKNOWN
