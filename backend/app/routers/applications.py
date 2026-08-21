from typing import Optional
from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.core.supabase_client import supabase
from app.dependencies.auth import CurrentUser, require_role

router = APIRouter(prefix="/applications", tags=["Applications"])

class ApplicationCreate(BaseModel):
    cohort_name: str

class ApplicationResponse(BaseModel):
    id: UUID
    founder_id: UUID
    cohort_name: str
    status: str
    decided_by: Optional[UUID] = None


class DecisionRequest(BaseModel):
    decision: str  # "accepted" | "rejected" | "waitlisted"


@router.post("", response_model=ApplicationResponse)
def apply(
    body: ApplicationCreate,
    user: CurrentUser = Depends(require_role("founder", allow_unverified=True))
):
    cohort_check = (
        supabase.table("cohorts")
        .select("id")
        .eq("name", body.cohort_name)
        .eq("status", "open")
        .maybe_single()
        .execute()
    )
    if not cohort_check or not cohort_check.data:
        raise HTTPException(status_code=400, detail="Not a currently open cohort")

    result = (
        supabase.table("program_applications")
        .insert({"founder_id": user.id, "cohort_name": body.cohort_name})
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to submit application")
    return ApplicationResponse(**result.data[0])


@router.get("/mine", response_model=list[ApplicationResponse])
def my_applications(user: CurrentUser = Depends(require_role("founder"))):
    result = (
        supabase.table("program_applications")
        .select("id, founder_id, cohort_name, status, decided_by")
        .eq("founder_id", user.id)
        .limit(50)
        .execute()
    )
    return [ApplicationResponse(**row) for row in (result.data or [])]


@router.get("", response_model=list[ApplicationResponse])
def list_applications(
    status: Optional[str] = None,
    admin_user: CurrentUser = Depends(require_role("admin")),
):
    query = supabase.table("program_applications").select(
        "id, founder_id, cohort_name, status, decided_by"
    )
    if status:
        query = query.eq("status", status)
    result = query.limit(50).execute()
    return [ApplicationResponse(**row) for row in (result.data or [])]


@router.patch("/{application_id}/decision", response_model=ApplicationResponse)
def decide_application(
    application_id: UUID,
    body: DecisionRequest,
    admin_user: CurrentUser = Depends(require_role("admin")),
):
    if body.decision not in ("accepted", "rejected", "waitlisted"):
        raise HTTPException(
            status_code=400,
            detail="decision must be 'accepted', 'rejected', or 'waitlisted'",
        )

    result = (
        supabase.table("program_applications")
        .update({
            "status": body.decision,
            "decided_by": admin_user.id,
            "decided_at": datetime.now(timezone.utc).isoformat(),
        })
        .eq("id", str(application_id))
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="Application not found")

    cohort_name = result.data[0]["cohort_name"]
    supabase.table("notifications").insert({
        "user_id": str(result.data[0]["founder_id"]),
        "type": "application_update",
        "payload": {
            "application_id": str(application_id),
            "cohort_name": cohort_name,
            "status": body.decision,
            "message": f"Your application to {cohort_name} was {body.decision}.",
        },
    }).execute()

    return ApplicationResponse(**result.data[0])