from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from postgrest.exceptions import APIError

from app.core.supabase_client import supabase
from app.dependencies.auth import CurrentUser, require_role

import logging

logger = logging.getLogger("uvicorn.error")

router = APIRouter(prefix="/investors", tags=["Investors"])

class InterestCreate(BaseModel):
    founder_id: UUID
    reason: str

class PassRequest(BaseModel):
    reason: str

class InterestResponse(BaseModel):
    id: UUID
    investor_id: UUID
    founder_id: UUID
    status: str
    pass_reason: str | None = None
    interest_reason: str | None = None

class InterestDetailResponse(BaseModel):
    id: UUID
    founder_id: UUID
    status: str
    pass_reason: str | None = None
    interest_reason: str | None = None
    founder_name: str
    startup_name: str | None = None
    idea_title: str | None = None
    tags: list[str] = []


@router.get("/interests/mine", response_model=list[InterestDetailResponse])
def my_interests(
    user: CurrentUser = Depends(require_role("investor")),
):
    interests = (
        supabase.table("investor_interests")
        .select("id, founder_id, status, pass_reason, interest_reason")
        .eq("investor_id", user.id)
        .order("id", desc=True)
        .execute()
    )
    rows = interests.data or []
    if not rows:
        return []

    founder_ids = list({row["founder_id"] for row in rows})

    users_res = (
        supabase.table("users")
        .select("id, name")
        .in_("id", founder_ids)
        .execute()
    )
    name_by_id = {u["id"]: u["name"] for u in (users_res.data or [])}

    profiles_res = (
        supabase.table("founder_profiles")
        .select("user_id, startup_name, sector, stage")
        .in_("user_id", founder_ids)
        .execute()
    )
    profile_by_id = {p["user_id"]: p for p in (profiles_res.data or [])}

    ideas_res = (
        supabase.table("ideas")
        .select("founder_id, title")
        .in_("founder_id", founder_ids)
        .execute()
    )
    idea_title_by_founder = {}
    idea_id_by_founder = {}
    for idea in ideas_res.data or []:
        # first idea found per founder — good enough for a display label
        idea_title_by_founder.setdefault(idea["founder_id"], idea["title"])
        idea_id_by_founder.setdefault(idea["founder_id"], idea["id"])

    out = []
    for row in rows:
        fid = row["founder_id"]
        fp = profile_by_id.get(fid, {})
        tags = [t for t in (fp.get("sector"), fp.get("stage")) if t]
        out.append(
            InterestDetailResponse(
                id=row["id"],
                founder_id=fid,
                status=row["status"],
                pass_reason=row.get("pass_reason"),
                interest_reason = row.get("interest_reason"),
                founder_name=name_by_id.get(fid, "Unknown founder"),
                startup_name=fp.get("startup_name"),
                idea_title=idea_title_by_founder.get(fid),
                tags=tags,
            )
        )
    return out

@router.post("/interests", response_model=InterestResponse)
def log_interest(
    body: InterestCreate,
    user: CurrentUser = Depends(require_role("investor")),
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
            supabase.table("investor_interests")
            .insert(
                {
                    "investor_id": user.id,
                    "founder_id": str(body.founder_id),
                    "status": "interested",
                    "interest_reason": body.reason,
                }
            )
            .execute()
        )
    except APIError as e:
        if "duplicate key" in str(e).lower() or "23505" in str(e):
            raise HTTPException(status_code=409, detail="Conflict: interest already logged for this founder")
        raise

    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to log interest")

    created = result.data[0]

    try:
        investor = (
            supabase.table("users")
            .select("name")
            .eq("id", user.id)
            .maybe_single()
            .execute()
        )
        investor_name = (investor.data or {}).get("name", "An investor") if investor else "An investor"

        supabase.table("notifications").insert({
            "user_id": str(body.founder_id),
            "type": "investor_interest",
            "payload": {
                "interest_id": str(created["id"]),
                "investor_id": str(user.id),
                "investor_name": investor_name,
                "reason": body.reason,
                "message": f"{investor_name} logged interest in your startup.",
            },
        }).execute()
    except Exception:
        logger.exception("Failed to insert investor_interest notification for interest %s", created["id"])

    return InterestResponse(**created)

@router.post("/interests/{interest_id}/pass", response_model=InterestResponse)
def pass_interest(
    interest_id: UUID,
    body: PassRequest,
    user: CurrentUser = Depends(require_role("investor")),
):
    result = (
        supabase.table("investor_interests")
        .update({"status": "passed", "pass_reason": body.reason})
        .eq("id", str(interest_id))
        .eq("investor_id", user.id)  # ownership check — service key bypasses RLS
        .execute()
    )
    if not result.data:
        raise HTTPException(
            status_code=404,
            detail="Interest not found or not owned by this investor",
        )

    return InterestResponse(**result.data[0])