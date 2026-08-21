import logging
from datetime import datetime, timezone
from uuid import UUID
from postgrest.exceptions import APIError
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.core.supabase_client import supabase
from app.dependencies.auth import CurrentUser, require_role

router = APIRouter(prefix="/connections", tags=["Connections"])
logger = logging.getLogger("uvicorn.error")

class FounderSummary(BaseModel):
    id: UUID
    name: str
    email: str
    phone_number: Optional[str] = None
    photo_url: Optional[str] = None
    startup_name: Optional[str] = None
    idea_summary: Optional[str] = None
    idea_id: Optional[UUID] = None

class InvestorSummary(BaseModel):
    id: UUID
    name: str
    email: str
    headline: Optional[str] = None
    phone_number: Optional[str] = None
    photo_url: Optional[str] = None

class ConnectionCreate(BaseModel):
    founder_id: UUID


class ConnectionResponse(BaseModel):
    id: UUID
    investor_id: UUID
    founder_id: UUID
    status: str
    founder: Optional[FounderSummary] = None
    investor: Optional[InvestorSummary] = None
    interest_status: Optional[str] = None
    interest_reason: Optional[str] = None

class DecisionRequest(BaseModel):
    decision: str  # "accepted" or "declined"

@router.post("", response_model=ConnectionResponse)
def request_connection(
    body: ConnectionCreate,
    user: CurrentUser = Depends(require_role("investor", "mentor")),
):
    founder_check = (
        supabase.table("users")
        .select("id")
        .eq("id", str(body.founder_id))
        .eq("role", "founder")
        .maybe_single()
        .execute()
    )
    if not founder_check or not founder_check.data:
        raise HTTPException(status_code=400, detail="founder_id does not belong to a valid founder")

    try:
        result = (
            supabase.table("connection_requests")
            .insert({"investor_id": user.id, "founder_id": str(body.founder_id)})
            .execute()
        )
    except APIError as e:
        if "duplicate key" in str(e).lower() or "23505" in str(e):
            raise HTTPException(status_code=409, detail="Conflict: Connection request already exists")
        raise
    
    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to create connection request")
    return ConnectionResponse(**result.data[0])


@router.get("/mine", response_model=list[ConnectionResponse])
def my_connections(user: CurrentUser = Depends(require_role("investor", "mentor", "founder"))):
    column = "founder_id" if user.role == "founder" else "investor_id"
    result = (
        supabase.table("connection_requests")
        .select("id, investor_id, founder_id, status")
        .eq(column, user.id)
        .limit(50)
        .execute()
    )
    rows = result.data or []
    if not rows:
        return []

    if user.role == "founder":
        investor_ids = list({row["investor_id"] for row in rows})

        investors_res = (
            supabase.table("users")
            .select("id, name, email, headline, phone_number, photo_url")
            .in_("id", investor_ids)
            .execute()
        )
        investor_by_id = {row["id"]: row for row in (investors_res.data or [])}

        interests_res = (
            supabase.table("investor_interests")
            .select("investor_id, status, pass_reason")
            .eq("founder_id", user.id)
            .in_("investor_id", investor_ids)
            .execute()
        )
        interest_by_investor_id = {row["investor_id"]: row for row in (interests_res.data or [])}

        out = []
        for row in rows:
            iid = row["investor_id"]
            investor_data = investor_by_id.get(iid)
            interest_data = interest_by_investor_id.get(iid)
            out.append(
                ConnectionResponse(
                    **row,
                    investor=InvestorSummary(**investor_data) if investor_data else None,
                    interest_status=interest_data.get("status") if interest_data else None,
                    interest_reason=interest_data.get("pass_reason") if interest_data else None,
                )
            )
        return out

    else:
        founder_ids = list({row["founder_id"] for row in rows})

        users_res = (
            supabase.table("users")
            .select("id, name, email, phone_number, photo_url")
            .in_("id", founder_ids)
            .execute()
        )
        user_by_id = {row["id"]: row for row in (users_res.data or [])}

        profiles_res = (
            supabase.table("founder_profiles")
            .select("user_id, startup_name, idea_summary")
            .in_("user_id", founder_ids)
            .execute()
        )
        profile_by_founder_id = {row["user_id"]: row for row in (profiles_res.data or [])}

        ideas_res = (
            supabase.table("ideas")
            .select("id, founder_id")
            .in_("founder_id", founder_ids)
            .execute()
        )

        idea_id_by_founder = {}
        for idea in ideas_res.data or []:
            idea_id_by_founder.setdefault(idea["founder_id"], idea["id"])

        out = []
        for row in rows:
            fid = row["founder_id"]
            user_data = user_by_id.get(fid)
            profile_data = profile_by_founder_id.get(fid, {})
            founder_summary = (
                FounderSummary(
                    id=fid,
                    name=user_data["name"],
                    email=user_data["email"],
                    phone_number=user_data.get("phone_number"),
                    photo_url=user_data.get("photo_url"),
                    startup_name=profile_data.get("startup_name"),
                    idea_summary=profile_data.get("idea_summary"),
                    ideas_id=idea_id_by_founder.get(fid),
                )
                if user_data
                else None
            )
            out.append(ConnectionResponse(**row, founder=founder_summary))
        return out

@router.patch("/{connection_id}/decision", response_model=ConnectionResponse)
def decide_connection(
    connection_id: UUID,
    body: DecisionRequest,
    user: CurrentUser = Depends(require_role("founder")),
):
    if body.decision not in ("accepted", "declined"):
        raise HTTPException(status_code=400, detail="decision must be 'accepted' or 'declined'")

    result = (
        supabase.table("connection_requests")
        .update({"status": body.decision, "decided_at": datetime.now(timezone.utc).isoformat()})
        .eq("id", str(connection_id))
        .eq("founder_id", user.id)  # ownership check — only the target founder decides
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="Connection request not found or not yours")

    try:
        founder = (
            supabase.table("users")
            .select("name")
            .eq("id", user.id)
            .maybe_single()
            .execute()
        )
        founder_name = (founder.data or {}).get("name", "A founder") if founder else "A founder"

        verb = "accepted" if body.decision == "accepted" else "declined"
        supabase.table("notifications").insert({
            "user_id": str(result.data[0]["investor_id"]),
            "type": "connection_request",
            "payload": {
                "connection_id": str(connection_id),
                "founder_id": str(user.id),
                "founder_name": founder_name,
                "status": body.decision,
                "message": f"{founder_name} {verb} your connection request.",
            },
        }).execute()
    except Exception:
        logger.exception("Failed to insert connection_request notification for connection %s", connection_id)

    return ConnectionResponse(**result.data[0])