from uuid import UUID

from fastapi import APIRouter, Depends

from app.dependencies.auth import require_role, CurrentUser
from app.models.schemas import ExecutionScoreResponse
from app.services.scoring_service import recalculate_execution_score

router = APIRouter(prefix="/founders", tags=["proof-of-execution"])


@router.post("/{founder_id}/execution-score/recalculate", response_model=ExecutionScoreResponse)
def recalculate(
    founder_id: UUID,
    _: CurrentUser = Depends(require_role("admin", "mentor")),
) -> ExecutionScoreResponse:
    return recalculate_execution_score(founder_id)
