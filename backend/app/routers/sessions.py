import logging
from typing import Optional
from uuid import UUID
from datetime import datetime
from postgrest.exceptions import APIError

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.core.supabase_client import supabase
from app.dependencies.auth import CurrentUser, require_role

router = APIRouter(prefix="/sessions", tags=["Sessions"])
logger = logging.getLogger("uvicorn.error")


class SessionCreate(BaseModel):
    target_user_id: UUID
    scheduled_at: datetime
    founder_goal: Optional[str] = None
    meeting_link: Optional[str] = None


class SessionResponse(BaseModel):
    id: UUID
    founder_id: UUID
    mentor_id: UUID
    scheduled_at: datetime
    founder_goal: Optional[str] = None
    meeting_link: Optional[str] = None
    status: str


class OutcomeUpdate(BaseModel):
    mentor_notes: Optional[str] = None
    action_items: Optional[list[str]] = None
    founder_rating: Optional[int] = None


@router.post("", response_model=SessionResponse)
def book_session(
    body: SessionCreate,
    user: CurrentUser = Depends(require_role("founder", "mentor")),
):
    if user.role == "founder":
        founder_id = user.id
        mentor_id = str(body.target_user_id)
        check_role, check_id = "mentor", mentor_id
    else:
        mentor_id = user.id
        founder_id = str(body.target_user_id)
        check_role, check_id = "founder", founder_id

    target_check = (
        supabase.table("users")
        .select("id")
        .eq("id", check_id)
        .eq("role", check_role)
        .maybe_single()
        .execute()
    )
    if not target_check or not target_check.data:
        raise HTTPException(status_code=400, detail=f"target_user_id does not belong to a valid {check_role}")

    try:
        result = (
            supabase.table("sessions")
            .insert({
                "founder_id": founder_id,
                "mentor_id": mentor_id,
                "scheduled_at": body.scheduled_at.isoformat(),
                "founder_goal": body.founder_goal,
                "meeting_link": body.meeting_link,
                "status": "scheduled",
            })
            .execute()
        )
    except APIError as e:
        if "duplicate key" in str(e).lower() or "23505" in str(e):
            raise HTTPException(status_code=409, detail="Conflict: Mentor slot already booked")
        raise

    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to create session")

    created = result.data[0]

    try:
        founder_row = supabase.table("users").select("name").eq("id", founder_id).maybe_single().execute()
        founder_name = (founder_row.data or {}).get("name", "The founder") if founder_row else "The founder"
        mentor_row = supabase.table("users").select("name").eq("id", mentor_id).maybe_single().execute()
        mentor_name = (mentor_row.data or {}).get("name", "The mentor") if mentor_row else "The mentor"

        initiator_name = founder_name if user.role == "founder" else mentor_name
        recipient_id = mentor_id if user.role == "founder" else founder_id

        supabase.table("notifications").insert({
            "user_id": str(recipient_id),
            "type": "session_booked",
            "payload": {
                "session_id": str(created["id"]),
                "founder_id": str(founder_id),
                "mentor_id": str(mentor_id),
                "founder_name": founder_name,
                "mentor_name": mentor_name,
                "scheduled_at": created["scheduled_at"],
                "founder_goal": created.get("founder_goal"),
                "message": f"{initiator_name} booked a session with you for {created['scheduled_at']}.",
            },
        }).execute()
    except Exception:
        logger.exception("Failed to insert session_booked notification for session %s", created["id"])

    return created

@router.get("/mine", response_model=list[SessionResponse])
def list_my_sessions(
    user: CurrentUser = Depends(require_role("mentor")),
):
    """Return the logged-in mentor's scheduled (not-yet-completed) sessions."""
    result = (
        supabase.table("sessions")
        .select("id, founder_id, mentor_id, scheduled_at, founder_goal, meeting_link, status")
        .eq("mentor_id", user.id)
        .eq("status", "scheduled")
        .order("scheduled_at", desc=False)
        .execute()
    )
    return result.data or []


@router.patch("/{session_id}/outcome")
def submit_outcome(
    session_id: UUID,
    body: OutcomeUpdate,
    user: CurrentUser = Depends(require_role("mentor")),
):
    session = (
        supabase.table("sessions")
        .select("id, mentor_id, founder_id")
        .eq("id", str(session_id))
        .eq("mentor_id", user.id)
        .maybe_single()
        .execute()
    )
    if not session or not session.data:
        raise HTTPException(status_code=404, detail="Session not found or not yours")

    updates = {k: v for k, v in body.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    outcome = (
        supabase.table("session_outcomes")
        .upsert({"session_id": str(session_id), **updates})
        .execute()
    )
    if not outcome.data:
        raise HTTPException(status_code=500, detail="Failed to save outcome")

    supabase.table("sessions").update({"status": "completed"}).eq(
        "id", str(session_id)
    ).execute()

    try:
        mentor = (
            supabase.table("users")
            .select("name")
            .eq("id", user.id)
            .maybe_single()
            .execute()
        )
        mentor_name = (mentor.data or {}).get("name", "Your mentor") if mentor else "Your mentor"

        supabase.table("notifications").insert({
            "user_id": str(session.data["founder_id"]),
            "type": "mentor_feedback_ready",
            "payload": {
                "session_id": str(session_id),
                "mentor_id": str(user.id),
                "mentor_name": mentor_name,
                "message": f"{mentor_name} left feedback on your session.",
            },
        }).execute()
    except Exception:
        logger.exception("Failed to insert mentor_feedback_ready notification for session %s", session_id)

    return outcome.data[0]