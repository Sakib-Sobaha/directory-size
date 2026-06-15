from fastapi import APIRouter, HTTPException, Query

from app.models import EntriesResponse, FolderSizeResponse, SortField, SortOrder
from app.security import validate_directory, validate_path
from app.services.scanner import list_directory, sort_entries
from app.services.sizing import compute_folder_size

router = APIRouter(tags=["entries"])


@router.get("/entries", response_model=EntriesResponse)
def get_entries(
    path: str = Query(..., description="Absolute directory path"),
    sort: SortField = Query(default=SortField.NAME),
    order: SortOrder = Query(default=SortOrder.ASC),
) -> EntriesResponse:
    try:
        directory = validate_directory(path)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except NotADirectoryError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except (PermissionError, ValueError) as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc

    try:
        entries = list_directory(directory)
    except PermissionError as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc

    sorted_entries = sort_entries(entries, sort, order)
    return EntriesResponse(
        path=str(directory),
        entries=sorted_entries,
        sort=sort,
        order=order,
    )


@router.get("/folder-size", response_model=FolderSizeResponse)
def get_folder_size(
    path: str = Query(..., description="Absolute directory path"),
) -> FolderSizeResponse:
    try:
        directory = validate_directory(path)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except NotADirectoryError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except (PermissionError, ValueError) as exc:
        raise HTTPException(status_code=403, detail=str(exc)) from exc

    result = compute_folder_size(directory)
    return FolderSizeResponse(
        path=result.path,
        size_bytes=result.size_bytes,
        file_count=result.file_count,
        folder_count=result.folder_count,
        duration_ms=result.duration_ms,
        truncated=result.truncated,
    )
