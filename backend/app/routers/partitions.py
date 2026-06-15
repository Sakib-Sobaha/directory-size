from fastapi import APIRouter, Query

from app.models import Partition
from app.services.partitions import list_partitions

router = APIRouter(prefix="/partitions", tags=["partitions"])


@router.get("", response_model=list[Partition])
def get_partitions(
    include_pseudo: bool = Query(default=False, description="Include pseudo filesystem mounts"),
) -> list[Partition]:
    return list_partitions(include_pseudo=include_pseudo)
