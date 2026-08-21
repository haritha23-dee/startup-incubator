from uuid import UUID

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.core.supabase_client import supabase
from app.dependencies.auth import CurrentUser, get_current_user

router = APIRouter(prefix="/cohorts", tags=["Cohorts"])


class CohortResponse(BaseModel):
    id: UUID
    name: str
    status: str


@router.get("", response_model=list[CohortResponse])
def list_open_cohorts(_: CurrentUser = Depends(get_current_user)):
    """
    Any signed-in user can see open cohorts — used to populate the
    "Apply to a cohort" dropdown on the founder Applications page.
    There's no admin UI to create cohorts yet; rows are added directly
    in Supabase (see schema_patch_cohorts_and_sessions.sql).
    """
    result = (
        supabase.table("cohorts")
        .select("id, name, status")
        .eq("status", "open")
        .order("name")
        .execute()
    )
    return [CohortResponse(**row) for row in (result.data or [])]
