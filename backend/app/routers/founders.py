from uuid import UUID
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.core.supabase_client import supabase
from app.dependencies.auth import CurrentUser, require_role

router = APIRouter(prefix="/founders", tags=["Founders"])


class SkillTagResponse(BaseModel):
    id: UUID
    name: str


@router.get("/skill-tags", response_model=list[SkillTagResponse])
def list_skill_tags(
    _: CurrentUser = Depends(require_role("founder", "admin", "mentor", allow_unverified=True)),
):
    """Skill tags to populate the mentor-request dropdown (see skill_tags table)."""
    result = (
        supabase.table("skill_tags")
        .select("id, name")
        .order("name")
        .execute()
    )
    return [SkillTagResponse(**row) for row in (result.data or [])]


class SkillGapCreate(BaseModel):
    skill_tag_id: UUID
    description: str


class SkillGapResponse(BaseModel):
    id: UUID
    founder_id: UUID
    skill_tag_id: UUID
    description: str
    status: str


@router.post("/skill-gaps", response_model=SkillGapResponse)
def create_skill_gap(
    body: SkillGapCreate,
    user: CurrentUser = Depends(require_role("founder")),
):
    result = (
        supabase.table("founder_skill_gap_requests")
        .insert({
            "founder_id": user.id,
            "skill_tag_id": str(body.skill_tag_id),
            "description": body.description,
        })
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to create skill gap request")
    return SkillGapResponse(**result.data[0])


@router.get("/skill-gaps/mine", response_model=list[SkillGapResponse])
def my_skill_gaps(user: CurrentUser = Depends(require_role("founder"))):
    result = (
        supabase.table("founder_skill_gap_requests")
        .select("id, founder_id, skill_tag_id, description, status")
        .eq("founder_id", user.id)
        .limit(50)
        .execute()
    )
    return [SkillGapResponse(**row) for row in (result.data or [])]


class AssignedMentorResponse(BaseModel):
    mentor_id: UUID
    name: str


@router.get("/mentors/mine", response_model=list[AssignedMentorResponse])
def my_assigned_mentors(user: CurrentUser = Depends(require_role("founder"))):
    """Mentors currently assigned to the logged-in founder, for use in booking UI."""
    assignments = (
        supabase.table("mentor_assignments")
        .select("mentor_id")
        .eq("founder_id", user.id)
        .eq("status", "active")
        .execute()
    )
    mentor_ids = [row["mentor_id"] for row in (assignments.data or [])]
    if not mentor_ids:
        return []

    mentors = (
        supabase.table("users")
        .select("id, name")
        .in_("id", mentor_ids)
        .execute()
    )
    return [
        AssignedMentorResponse(mentor_id=row["id"], name=row.get("name") or "Unnamed mentor")
        for row in (mentors.data or [])
    ]


class MyMentorDetailResponse(BaseModel):
    assignment_id: UUID
    mentor_id: UUID
    name: str
    email: str
    photo_url: Optional[str] = None
    headline: Optional[str] = None
    skill_tags: list[str] = []
    source: Optional[str] = None


@router.get("/my-mentor", response_model=list[MyMentorDetailResponse])
def my_mentor_detail(user: CurrentUser = Depends(require_role("founder"))):
    """
    Full mentor profile detail for the founder-facing /founder/my-mentor page
    (Feature 6) — a founder can have more than one active assignment, so this
    returns a list; the page conditionally renders an empty state when it's
    empty (no match made yet) instead of a single nullable object.
    """
    assignments = (
        supabase.table("mentor_assignments")
        .select("id, mentor_id, source")
        .eq("founder_id", user.id)
        .eq("status", "active")
        .execute()
    )
    rows = assignments.data or []
    if not rows:
        return []

    mentor_ids = [r["mentor_id"] for r in rows]
    mentors = (
        supabase.table("users")
        .select("id, name, email, photo_url, headline")
        .in_("id", mentor_ids)
        .execute()
    )
    mentor_by_id = {m["id"]: m for m in (mentors.data or [])}

    skills = (
        supabase.table("mentor_skills")
        .select("mentor_id, skill_tags(name)")
        .in_("mentor_id", mentor_ids)
        .execute()
    )
    skills_by_mentor: dict[str, list[str]] = {}
    for row in skills.data or []:
        tag = (row.get("skill_tags") or {}).get("name")
        if tag:
            skills_by_mentor.setdefault(row["mentor_id"], []).append(tag)

    out = []
    for r in rows:
        m = mentor_by_id.get(r["mentor_id"])
        if not m:
            continue
        out.append(
            MyMentorDetailResponse(
                assignment_id=r["id"],
                mentor_id=r["mentor_id"],
                name=m.get("name") or "Unnamed mentor",
                email=m.get("email", ""),
                photo_url=m.get("photo_url"),
                headline=m.get("headline"),
                skill_tags=skills_by_mentor.get(r["mentor_id"], []),
                source=r.get("source"),
            )
        )
    return out
