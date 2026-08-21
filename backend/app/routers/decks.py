from uuid import UUID
from fastapi import APIRouter, Depends
from fastapi import HTTPException
from postgrest.exceptions import APIError
from app.core.supabase_client import supabase
from app.models.schemas import GatedDeckResponse
from app.services.deck_service import get_gated_deck
from app.dependencies.auth import CurrentUser, require_role

router = APIRouter(prefix="/decks", tags=["Decks"])

@router.get("/{idea_id}", response_model=GatedDeckResponse)
def gated_deck(
    idea_id: UUID,
    user: CurrentUser = Depends(require_role("investor", "mentor", "admin"))
):
    return get_gated_deck(idea_id, UUID(user.id))

def get_gated_deck(idea_id: UUID, investor_id: UUID) -> GatedDeckResponse:
    try:
        result = (
            supabase.rpc(
                "get_idea_gated_for_investor",
                {"p_idea_id": str(idea_id), "p_investor_id": str(investor_id)},
            )
            .maybe_single()
            .execute()
        )
    except APIError as e:
        if getattr(e, "code", None) == "PGRST116":
            raise HTTPException(
                status_code=403,
                detail="Not authorized to view this deck or deck not found",
            )
        raise HTTPException(status_code=500, detail="Unexpected database error")

    if not result or not result.data:
        raise HTTPException(
            status_code=403,
            detail="Not authorized to view this deck or deck not found",
        )

    row = result.data
    return GatedDeckResponse(
        idea_id=row["idea_id"],
        founder_id=row["founder_id"],
        full_deck_url=row["full_deck_url"],
        nda_summary=row.get("nda_summary"),
    )