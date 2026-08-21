from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, model_validator

from app.core.supabase_client import supabase
from app.dependencies.auth import CurrentUser, get_current_user

router = APIRouter(prefix="/verification-documents", tags=["Verification"])


class VerificationDocCreate(BaseModel):
    doc_type: str  # "business_reg" | "college_id" | "linkedin" | "accreditation_proof"
    file_url: Optional[str] = None
    linkedin_url: Optional[str] = None

    @model_validator(mode="after")
    def require_one_proof(self):
        if not self.file_url and not self.linkedin_url:
            raise ValueError("Provide either file_url or linkedin_url")
        return self


class VerificationDocResponse(BaseModel):
    id: UUID
    user_id: UUID
    doc_type: str
    file_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    status: str


@router.post("", response_model=VerificationDocResponse)
def submit_verification_document(
    body: VerificationDocCreate,
    user: CurrentUser = Depends(get_current_user),  # allow_unverified implicit — this IS how you get verified
):
    result = (
        supabase.table("verification_documents")
        .insert({
            "user_id": user.id,
            "doc_type": body.doc_type,
            "file_url": body.file_url,
            "linkedin_url": body.linkedin_url,
            "status": "pending",
        })
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=500, detail="Failed to submit document")
    return VerificationDocResponse(**result.data[0])


@router.get("/mine", response_model=list[VerificationDocResponse])
def my_verification_documents(user: CurrentUser = Depends(get_current_user)):
    result = (
        supabase.table("verification_documents")
        .select("id, user_id, doc_type, file_url, linkedin_url, status")
        .eq("user_id", user.id)
        .execute()
    )
    return [VerificationDocResponse(**row) for row in (result.data or [])]