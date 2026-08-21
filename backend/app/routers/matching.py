from uuid import UUID
from fastapi import APIRouter, Depends      #type: ignore
from app.dependencies.auth import require_role, CurrentUser
from app.models.schemas import MatchResponse
from app.services.matching_service import match_mentor_to_gap

router = APIRouter(prefix="/matchmaking", tags=["mentor-matchmaking"])


"""@router.post("/skill-gaps/{gap_request_id}/match", response_model=MatchResponse)
def match(
    gap_request_id: UUID,
    _: CurrentUser = Depends(require_role("admin")),
) -> MatchResponse:
    return match_mentor_to_gap(gap_request_id)
"""