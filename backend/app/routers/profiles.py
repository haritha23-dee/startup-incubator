from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from postgrest.exceptions import APIError

from app.core.supabase_client import supabase
from app.dependencies.auth import CurrentUser, get_current_user
from app.routers.admin import _resolve_or_create_skill_tags

router = APIRouter(prefix="/profiles", tags=["Profiles"])


class ProfileResponse(BaseModel):
    id: UUID
    name: str
    email: str
    role: str
    verification_status: str
    photo_url: Optional[str] = None
    headline: Optional[str] = None
    phone_number: Optional[str] = None
    # founder-only
    startup_name: Optional[str] = None
    idea_summary: Optional[str] = None
    stage: Optional[str] = None
    sector: Optional[str] = None
    execution_score: Optional[float] = None
    # mentor-only
    skill_tags: Optional[list[str]] = None


class ProfileUpdate(BaseModel):
    phone_number: Optional[str] = None
    # founder fields
    startup_name: Optional[str] = None
    idea_summary: Optional[str] = None
    stage: Optional[str] = None
    sector: Optional[str] = None
    # mentor fields
    headline: Optional[str] = None
    photo_url: Optional[str] = None
    skill_tags: Optional[list[str]] = None


@router.get("/me", response_model=ProfileResponse)
def get_my_profile(user: CurrentUser = Depends(get_current_user)):
    base = (
        supabase.table("users")
        .select("id, name, email, role, verification_status, photo_url, headline, phone_number")
        .eq("id", user.id)
        .maybe_single()
        .execute()
    )
    if not base or not base.data:
        raise HTTPException(status_code=404, detail="User not found")

    data = base.data

    if user.role == "founder":
        fp = (
            supabase.table("founder_profiles")
            .select("startup_name, idea_summary, stage, sector, execution_score")
            .eq("user_id", user.id)
            .maybe_single()
            .execute()
        )
        if fp and fp.data:
            data.update(fp.data)

    elif user.role == "mentor":
        skills = (
            supabase.table("mentor_skills")
            .select("skill_tags(name)")
            .eq("mentor_id", user.id)
            .execute()
        )
        data["skill_tags"] = [
            row["skill_tags"]["name"] for row in (skills.data or []) if row.get("skill_tags")
        ]

    return ProfileResponse(**data)


@router.patch("/me", response_model=ProfileResponse)
def update_my_profile(
    body: ProfileUpdate,
    user: CurrentUser = Depends(get_current_user),
):
    made_change = False

    # Shared fields every role can set — applied once, up front, so they're
    # never dropped for founders/mentors and never blocked for investors/admins.
    user_updates = {
        k: v
        for k, v in body.model_dump(include={"phone_number", "photo_url", "headline"}).items()
        if v is not None
    }
    if user_updates:
        supabase.table("users").update(user_updates).eq("id", user.id).execute()
        made_change = True

    if user.role == "founder":
        founder_updates = {
            k: v
            for k, v in body.model_dump(include={"startup_name", "idea_summary", "stage", "sector"}).items()
            if v is not None
        }
        if founder_updates:
            founder_updates["user_id"] = str(user.id)
            try:
                result = (
                    supabase.table("founder_profiles")
                    .upsert(founder_updates, on_conflict="user_id")
                    .execute()
                )
            except APIError as e:
                raise HTTPException(
                    status_code=400,
                    detail=f"Could not save startup profile: {e.message}",
                )
            if not result.data:
                raise HTTPException(status_code=500, detail="Could not save startup profile")
            made_change = True

    elif user.role == "mentor" and body.skill_tags is not None:
        tag_rows = _resolve_or_create_skill_tags(body.skill_tags)
        supabase.table("mentor_skills").delete().eq("mentor_id", user.id).execute()
        for tag in tag_rows:
            try:
                supabase.table("mentor_skills").insert({
                    "mentor_id": user.id,
                    "skill_tag_id": tag["id"],
                }).execute()
            except Exception:
                pass
        made_change = True

    if not made_change:
        raise HTTPException(status_code=400, detail="No fields to update")

    return get_my_profile(user)