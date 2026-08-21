from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.core.supabase_client import supabase
from app.dependencies.auth import CurrentUser, require_role, get_current_user

router = APIRouter(prefix="/ideas", tags=["Ideas"])

class IdeaCreate(BaseModel):
    title: str
    teaser_text: str
    nda_summary: Optional[str] = None
    full_deck_url: Optional[str] = None


class IdeaUpdate(BaseModel):
    title: Optional[str] = None
    teaser_text: Optional[str] = None
    nda_summary: Optional[str] = None
    full_deck_url: Optional[str] = None


class IdeaTeaserResponse(BaseModel):
    id: UUID
    founder_id: UUID
    title: str
    teaser_text: str


class IdeaFullResponse(IdeaTeaserResponse):
    nda_summary: Optional[str] = None
    full_deck_url: Optional[str] = None


@router.post("", response_model=IdeaFullResponse)
def create_idea(
    body: IdeaCreate,
    user: CurrentUser = Depends(require_role("founder")),
):
    result = (
        supabase.table("ideas")
        .insert({"founder_id": user.id, **body.model_dump()})
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to create idea")
    return IdeaFullResponse(**result.data[0])


@router.get("", response_model=list[IdeaTeaserResponse])
def list_ideas(_: CurrentUser = Depends(get_current_user)):
    # teaser-only, matches ideas_teaser view — safe for any authenticated role
    result = (
        supabase.table("ideas")
        .select("id, founder_id, title, teaser_text")
        .limit(50)
        .execute()
    )
    return [IdeaTeaserResponse(**row) for row in (result.data or [])]


@router.get("/mine", response_model=list[IdeaFullResponse])
def my_ideas(user: CurrentUser = Depends(require_role("founder"))):
    result = (
        supabase.table("ideas")
        .select("id, founder_id, title, teaser_text, nda_summary, full_deck_url")
        .limit(50)
        .eq("founder_id", user.id)
        .execute()
    )
    return [IdeaFullResponse(**row) for row in (result.data or [])]


@router.patch("/{idea_id}", response_model=IdeaFullResponse)
def update_idea(
    idea_id: UUID,
    body: IdeaUpdate,
    user: CurrentUser = Depends(require_role("founder")),
):
    updates = {k: v for k, v in body.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    result = (
        supabase.table("ideas")
        .update(updates)
        .eq("id", str(idea_id))
        .eq("founder_id", user.id)  # ownership check
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="Idea not found or not yours")
    return IdeaFullResponse(**result.data[0])