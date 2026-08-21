import logging
from typing import Optional
from uuid import UUID
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from postgrest.exceptions import APIError

from app.core.supabase_client import supabase
from app.dependencies.auth import CurrentUser, require_role

router = APIRouter(prefix="/investor-sessions", tags=["Investor Sessions"])
logger = logging.getLogger("uvicorn.error")


class InvestorSessionCreate(BaseModel):
    target_user_id: UUID
    scheduled_at: datetime
    agenda: Optional[str] = None
    meeting_link: Optional[str] = None


class InvestorSessionResponse(BaseModel):
    id: UUID
    investor_id: UUID
    founder_id: UUID
    scheduled_at: datetime
    agenda: Optional[str] = None
    meeting_link: Optional[str] = None
    status: str
    founder_name: Optional[str] = None
    investor_name: Optional[str] = None

@router.post("", response_model=InvestorSessionResponse)
def book_investor_session(
    body: InvestorSessionCreate,
    user: CurrentUser = Depends(require_role("investor", "founder")),
):
    if user.role == "investor":
        investor_id = user.id
        founder_id = str(body.target_user_id)
    else:
        investor_id = str(body.target_user_id)
        founder_id = user.id

    # Eligibility: only a pair with an accepted connection can book —
    # symmetric regardless of who initiates.
    connection_check = (
        supabase.table("connection_requests")
        .select("id")
        .eq("investor_id", investor_id)
        .eq("founder_id", founder_id)
        .eq("status", "accepted")
        .maybe_single()
        .execute()
    )
    if not connection_check or not connection_check.data:
        raise HTTPException(
            status_code=400,
            detail="You can only book a call once the connection between you has been accepted.",
        )

    try:
        result = (
            supabase.table("investor_sessions")
            .insert({
                "investor_id": investor_id,
                "founder_id": founder_id,
                "scheduled_at": body.scheduled_at.isoformat(),
                "agenda": body.agenda,
                "meeting_link": body.meeting_link,
                "status": "scheduled",
            })
            .execute()
        )
    except APIError as e:
        if "duplicate key" in str(e).lower() or "23505" in str(e):
            raise HTTPException(status_code=409, detail="Conflict: session slot already booked")
        raise

    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to create session")

    created = result.data[0]

    try:
        investor_row = (
            supabase.table("users").select("name").eq("id", investor_id).maybe_single().execute()
        )
        investor_name = (investor_row.data or {}).get("name", "The investor") if investor_row else "The investor"

        founder_row = (
            supabase.table("users").select("name").eq("id", founder_id).maybe_single().execute()
        )
        founder_name = (founder_row.data or {}).get("name", "The founder") if founder_row else "The founder"

        initiator_name = investor_name if user.role == "investor" else founder_name
        recipient_id = founder_id if user.role == "investor" else investor_id

        supabase.table("notifications").insert({
            "user_id": str(recipient_id),
            "type": "session_booked",
            "payload": {
                "session_id": str(created["id"]),
                "investor_id": str(investor_id),
                "founder_id": str(founder_id),
                "investor_name": investor_name,
                "founder_name": founder_name,
                "scheduled_at": created["scheduled_at"],
                "message": f"{initiator_name} booked a call with you for {created['scheduled_at']}.",
            },
        }).execute()
    except Exception:
        logger.exception("Failed to insert session_booked notification for investor session %s", created["id"])

    return InvestorSessionResponse(**created)

@router.get("/mine", response_model=list[InvestorSessionResponse])
def my_investor_sessions(
    user: CurrentUser = Depends(require_role("investor", "founder")),
):
    """
    Investor: calls they've booked, with the founder's name resolved.
    Founder: calls investors have booked with them, with the investor's
    name resolved — unlike sessions.py, both sides get a populated list.
    """
    column = "investor_id" if user.role == "investor" else "founder_id"
    result = (
        supabase.table("investor_sessions")
        .select("id, investor_id, founder_id, scheduled_at, agenda, meeting_link, status")
        .eq(column, user.id)
        .order("scheduled_at", desc=False)
        .execute()
    )
    rows = result.data or []
    if not rows:
        return []

    other_ids = list({
        row["founder_id"] if user.role == "investor" else row["investor_id"]
        for row in rows
    })
    names_res = (
        supabase.table("users")
        .select("id, name")
        .in_("id", other_ids)
        .execute()
    )
    name_by_id = {row["id"]: row["name"] for row in (names_res.data or [])}

    out = []
    for row in rows:
        if user.role == "investor":
            out.append(InvestorSessionResponse(**row, founder_name=name_by_id.get(row["founder_id"])))
        else:
            out.append(InvestorSessionResponse(**row, investor_name=name_by_id.get(row["investor_id"])))
    return out