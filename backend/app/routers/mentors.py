from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from postgrest.exceptions import APIError

from app.core.supabase_client import supabase
from app.dependencies.auth import CurrentUser, require_role
from typing import Optional

router = APIRouter(prefix="/mentors", tags=["Mentors"])


class OpenSkillGapResponse(BaseModel):
    id: UUID
    founder_id: UUID
    founder_name: str
    skill_tag_id: UUID
    skill_tag_name: str
    description: str
    # True when this skill tag is also one of the requesting mentor's own
    # skill_tags — a lightweight relevance hint, not a hard filter, so a
    # mentor can still see (and apply to) requests outside their tagged
    # skills if they genuinely have relevant experience.
    matches_your_skills: bool


@router.get("/skill-gaps/open", response_model=list[OpenSkillGapResponse])
def list_open_skill_gaps(
    user: CurrentUser = Depends(require_role("mentor")),
):
    my_skills = (
        supabase.table("mentor_skills")
        .select("skill_tag_id")
        .eq("mentor_id", user.id)
        .execute()
    )
    my_skill_ids = {row["skill_tag_id"] for row in (my_skills.data or [])}

    gaps = (
        supabase.table("founder_skill_gap_requests")
        .select(
            "id, founder_id, skill_tag_id, description, status, "
            "users!founder_skill_gap_requests_founder_id_fkey(name), "
            "skill_tags(name)"
        )
        .eq("status", "open")
        .order("id", desc=True)
        .limit(100)
        .execute()
    )

    out = []
    for row in gaps.data or []:
        out.append(
            OpenSkillGapResponse(
                id=row["id"],
                founder_id=row["founder_id"],
                founder_name=(row.get("users") or {}).get("name", "Unknown founder"),
                skill_tag_id=row["skill_tag_id"],
                skill_tag_name=(row.get("skill_tags") or {}).get("name", "Unknown skill"),
                description=row["description"],
                matches_your_skills=row["skill_tag_id"] in my_skill_ids,
            )
        )
    return out


class MentorInterestCreate(BaseModel):
    gap_request_id: UUID
    relevance_note: str


class MentorInterestResponse(BaseModel):
    id: UUID
    gap_request_id: UUID
    relevance_note: str
    status: str


@router.post("/interests", response_model=MentorInterestResponse)
def express_interest(
    body: MentorInterestCreate,
    user: CurrentUser = Depends(require_role("mentor")),
):
    gap_check = (
        supabase.table("founder_skill_gap_requests")
        .select("id, status")
        .eq("id", str(body.gap_request_id))
        .maybe_single()
        .execute()
    )
    if not gap_check or not gap_check.data:
        raise HTTPException(status_code=404, detail="Skill gap request not found")
    if gap_check.data["status"] != "open":
        raise HTTPException(status_code=409, detail="This skill gap request is no longer open")

    try:
        result = (
            supabase.table("mentor_skill_gap_interests")
            .insert(
                {
                    "mentor_id": user.id,
                    "gap_request_id": str(body.gap_request_id),
                    "relevance_note": body.relevance_note,
                    "status": "submitted",
                }
            )
            .execute()
        )
    except APIError as e:
        if "duplicate key" in str(e).lower() or "23505" in str(e):
            raise HTTPException(
                status_code=409,
                detail="You've already expressed interest in this skill gap request",
            )
        raise

    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to submit interest")

    return MentorInterestResponse(**result.data[0])


class MentorInterestDetailResponse(BaseModel):
    id: UUID
    gap_request_id: UUID
    relevance_note: str
    status: str
    founder_name: str
    skill_tag_name: str
    gap_description: str


@router.get("/interests/mine", response_model=list[MentorInterestDetailResponse])
def my_interests(
    user: CurrentUser = Depends(require_role("mentor")),
):
    interests = (
        supabase.table("mentor_skill_gap_interests")
        .select("id, gap_request_id, relevance_note, status")
        .eq("mentor_id", user.id)
        .order("id", desc=True)
        .execute()
    )
    rows = interests.data or []
    if not rows:
        return []

    gap_ids = list({row["gap_request_id"] for row in rows})
    gaps = (
        supabase.table("founder_skill_gap_requests")
        .select(
            "id, description, skill_tags(name), "
            "users!founder_skill_gap_requests_founder_id_fkey(name)"
        )
        .in_("id", gap_ids)
        .execute()
    )
    gap_by_id = {g["id"]: g for g in (gaps.data or [])}

    out = []
    for row in rows:
        gap = gap_by_id.get(row["gap_request_id"], {})
        out.append(
            MentorInterestDetailResponse(
                id=row["id"],
                gap_request_id=row["gap_request_id"],
                relevance_note=row["relevance_note"],
                status=row["status"],
                founder_name=(gap.get("users") or {}).get("name", "Unknown founder"),
                skill_tag_name=(gap.get("skill_tags") or {}).get("name", "Unknown skill"),
                gap_description=gap.get("description", ""),
            )
        )
    return out

class SessionSummary(BaseModel):
    id: UUID
    scheduled_at: str
    founder_goal: Optional[str] = None
    meeting_link: Optional[str] = None


class AssignedFounderDetailResponse(BaseModel):
    assignment_id: UUID
    founder_id: UUID
    assigned_at: str
    name: str
    email: str
    phone_number: Optional[str] = None
    photo_url: Optional[str] = None
    startup_name: Optional[str] = None
    idea_summary: Optional[str] = None
    stage: Optional[str] = None
    sector: Optional[str] = None
    sessions: list[SessionSummary] = []


@router.get("/founders/mine", response_model=list[AssignedFounderDetailResponse])
def my_assigned_founders_detail(
    user: CurrentUser = Depends(require_role("mentor")),
):
    assignments = (
        supabase.table("mentor_assignments")
        .select("id, founder_id, assigned_at")
        .eq("mentor_id", user.id)
        .eq("status", "active")
        .execute()
    )
    rows = assignments.data or []
    if not rows:
        return []
    founder_ids = [r["founder_id"] for r in rows]

    users_res = (
        supabase.table("users")
        .select("id, name, email, phone_number, photo_url, startup_name, idea_summary, stage, sector")
        .in_("id", founder_ids)
        .execute()
    )
    user_by_id = {u["id"]: u for u in (users_res.data or [])}

    # founder_profiles as a fallback — the same field can live in either
    # place depending on which form the founder used, users-table wins.
    profiles_res = (
        supabase.table("founder_profiles")
        .select("user_id, startup_name, idea_summary, stage, sector")
        .in_("user_id", founder_ids)
        .execute()
    )
    profile_by_id = {p["user_id"]: p for p in (profiles_res.data or [])}

    sessions_res = (
        supabase.table("sessions")
        .select("id, founder_id, scheduled_at, founder_goal, meeting_link")
        .eq("mentor_id", user.id)
        .eq("status", "scheduled")
        .in_("founder_id", founder_ids)
        .order("scheduled_at")
        .execute()
    )
    sessions_by_founder: dict[str, list[dict]] = {}
    for s in sessions_res.data or []:
        sessions_by_founder.setdefault(s["founder_id"], []).append(s)

    out = []
    for r in rows:
        fid = r["founder_id"]
        u = user_by_id.get(fid, {})
        p = profile_by_id.get(fid, {})
        out.append(AssignedFounderDetailResponse(
            assignment_id=r["id"],
            founder_id=fid,
            assigned_at=r["assigned_at"],
            name=u.get("name") or "Unnamed founder",
            email=u.get("email", ""),
            phone_number=u.get("phone_number"),
            photo_url=u.get("photo_url"),
            startup_name=u.get("startup_name") or p.get("startup_name"),
            idea_summary=u.get("idea_summary") or p.get("idea_summary"),
            stage=u.get("stage") or p.get("stage"),
            sector=u.get("sector") or p.get("sector"),
            sessions=[SessionSummary(**s) for s in sessions_by_founder.get(fid, [])],
        ))
    return out
