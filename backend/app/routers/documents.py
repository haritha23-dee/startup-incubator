from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.core.supabase_client import supabase
from app.dependencies.auth import CurrentUser, get_current_user

router = APIRouter(prefix="/documents", tags=["Documents"])


class DocumentCreate(BaseModel):
    doc_type: str  # "pitch_deck" | "business_plan" | "report" | "other"
    file_url: str
    version: Optional[int] = 1


class DocumentResponse(BaseModel):
    id: UUID
    owner_id: UUID
    doc_type: str
    file_url: str
    version: int


VALID_DOC_TYPES = {"pitch_deck", "business_plan", "report", "other"}


@router.post("", response_model=DocumentResponse)
def upload_document_metadata(
    body: DocumentCreate,
    user: CurrentUser = Depends(get_current_user),
):
    if body.doc_type not in VALID_DOC_TYPES:
        raise HTTPException(status_code=400, detail=f"doc_type must be one of {VALID_DOC_TYPES}")

    result = (
        supabase.table("documents")
        .insert({
            "owner_id": user.id,
            "doc_type": body.doc_type,
            "file_url": body.file_url,
            "version": body.version,
        })
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to save document metadata")
    return DocumentResponse(**result.data[0])


@router.get("/mine", response_model=list[DocumentResponse])
def my_documents(user: CurrentUser = Depends(get_current_user)):
    result = (
        supabase.table("documents")
        .select("id, owner_id, doc_type, file_url, version")
        .eq("owner_id", user.id)
        .limit(50)
        .execute()
    )
    return [DocumentResponse(**row) for row in (result.data or [])]