import logging
from fastapi import APIRouter, Depends, HTTPException
from uuid import UUID
from pydantic import BaseModel
from datetime import datetime, timezone

from app.dependencies.auth import CurrentUser, require_role
from app.core.supabase_client import supabase

from typing import Optional
from pydantic import BaseModel

router = APIRouter(prefix="/admin", tags=["Admin"])
logger = logging.getLogger("uvicorn.error")

def _notify(user_id: str, notif_type: str, payload: dict) -> None:
    try:
        supabase.table("notifications").insert({
            "user_id": str(user_id),
            "type": notif_type,
            "payload": payload,
        }).execute()
    except Exception:
        logger.exception("Failed to insert %s notification for user %s", notif_type, user_id)

class ApprovalResponse(BaseModel):
    status: str
    message: str
    user_id: UUID


class PendingApprovalResponse(BaseModel):
    id: UUID
    name: str
    email: str
    role: str
    verification_status: str
    linkedin_url: Optional[str] = None

@router.get("/pending-founders", response_model=list[PendingApprovalResponse])
def list_pending_founders(
    admin_user: CurrentUser = Depends(require_role("admin")),
):
    """
    Admin only: lists any user (founder, mentor, or investor) whose account
    is still awaiting verification, including their LinkedIn URL.
    """
    result = (
        supabase.table("users")
        .select("id, name, email, role, verification_status")
        .eq("verification_status", "pending")
        .neq("role", "admin")
        .order("email")
        .execute()
    )
    rows = result.data or []
    if not rows:
        return []

    user_ids = [str(row["id"]) for row in rows]

    linkedin_docs = (
        supabase.table("verification_documents")
        .select("user_id, linkedin_url")
        .eq("doc_type", "linkedin")
        .in_("user_id", user_ids)
        .execute()
    )

    accreditation_docs = (
        supabase.table("verification_documents")
        .select("user_id, linkedin_url")
        .eq("doc_type", "accreditation_proof")
        .in_("user_id", user_ids)
        .execute()
    )

    linkedin_by_user: dict[str, str] = {}
    for doc in (linkedin_docs.data or []) + (accreditation_docs.data or []):
        url = doc.get("linkedin_url")
        uid = str(doc.get("user_id"))
        if url and uid:
            linkedin_by_user[uid] = url

    return [
        PendingApprovalResponse(
            **row, 
            linkedin_url=linkedin_by_user.get(str(row["id"]))
        ) 
        for row in rows
    ]

@router.post("/founders/{user_id}/approve", response_model=ApprovalResponse)
def approve_founder(
    user_id: UUID,
    admin_user: CurrentUser = Depends(require_role("admin")),
):
    target = (
        supabase.table("users")
        .select("role")
        .eq("id", str(user_id))
        .maybe_single()
        .execute()
    )
    if not target or not target.data:
        raise HTTPException(status_code=404, detail="User not found")

    role = target.data["role"]

    result = (
        supabase.table("users")
        .update({"verification_status": "verified"})
        .eq("id", str(user_id))
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="User not found")

    if role == "founder":
        _notify(user_id, "founder_approved", {
            "message": "Your founder account has been approved. You can now access the full dashboard.",
        })
    else:
        _notify(user_id, "account_approved", {
            "role": role,
            "message": f"Your {role} account has been approved. You can now access the full dashboard.",
        })
    
    return ApprovalResponse(
        status="success",
        message=f"{role.capitalize()} approved.",
        user_id=user_id,
    )

class RejectAccountRequest(BaseModel):
    reason: str

@router.post("/founders/{user_id}/reject", response_model=ApprovalResponse)
def reject_founder(
    user_id: UUID,
    body: RejectAccountRequest,
    admin_user: CurrentUser = Depends(require_role("admin")),
):
    target = (
        supabase.table("users")
        .select("role")
        .eq("id", str(user_id))
        .maybe_single()
        .execute()
    )
    if not target or not target.data:
        raise HTTPException(status_code=404, detail="User not found")

    role = target.data["role"]

    result = (
        supabase.table("users")
        .update({"verification_status": "rejected"})
        .eq("id", str(user_id))
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="User not found")

    return ApprovalResponse(
        status="rejected",
        message=f"{role.capitalize()} rejected.",
        user_id=user_id,
    )

class PendingDocResponse(BaseModel):
    id: UUID
    user_id: UUID
    user_name: str
    user_email: str
    user_role: str
    doc_type: str
    file_url: Optional[str] = None
    linkedin_url: Optional[str] = None

@router.get("/verification-documents", response_model=list[PendingDocResponse])
def list_pending_verification_documents(
    admin_user: CurrentUser = Depends(require_role("admin")),
):
    result = (
        supabase.table("verification_documents")
        .select("id, user_id, doc_type, file_url, linkedin_url, users!verification_documents_user_id_fkey(name, email, role)")
        .eq("status", "pending")
        .order("created_at")
        .execute()
    )
    return [
        PendingDocResponse(
            id=row["id"], user_id=row["user_id"],
            user_name=row["users"]["name"], user_email=row["users"]["email"],
            user_role=row["users"]["role"], doc_type=row["doc_type"],
            file_url=row.get("file_url"), linkedin_url=row.get("linkedin_url"),
        )
        for row in (result.data or [])
    ]

@router.post("/kyc/{doc_id}/approve", response_model=ApprovalResponse)
def approve_kyc_document(
    doc_id: UUID,
    admin_user: CurrentUser = Depends(require_role("admin")),
):
    current_time = datetime.now(timezone.utc).isoformat()
    
    doc = (
        supabase.table("verification_documents")
        .update({
            "status": "verified", 
            "reviewed_by": admin_user.id, 
            "reviewed_at": current_time
        })
        .eq("id", str(doc_id))
        .execute()
    )
    
    if not doc.data:
        raise HTTPException(status_code=404, detail="Document not found")

    target_user_id = doc.data[0]["user_id"]
    
    remaining = (
        supabase.table("verification_documents")
        .select("id")
        .eq("user_id", target_user_id)
        .neq("status", "verified")
        .execute()
    )
    
    now_verified = False
    if not remaining.data:
        supabase.table("users").update({
            "verification_status": "verified"
        }).eq("id", target_user_id).execute()
        now_verified = True

    doc_type = doc.data[0].get("doc_type", "document")
    _notify(target_user_id, "kyc_document_approved", {
        "doc_id": str(doc_id),
        "doc_type": doc_type,
        "account_verified": now_verified,
        "message": (
            f"Your {doc_type.replace('_', ' ')} was approved. "
            + ("Your account is now fully verified." if now_verified else "A few more documents are still pending review.")
        ),
    })

    return ApprovalResponse(
        status="success", 
        message="Document approved.", 
        user_id=target_user_id
    )

class RejectionRequest(BaseModel):
    reason: str


@router.post("/kyc/{doc_id}/reject", response_model=ApprovalResponse)
def reject_kyc_document(
    doc_id: UUID,
    body: RejectionRequest,
    admin_user: CurrentUser = Depends(require_role("admin")),
):
    current_time = datetime.now(timezone.utc).isoformat()

    doc = (
        supabase.table("verification_documents")
        .update({
            "status": "rejected",
            "reviewed_by": admin_user.id,
            "reviewed_at": current_time,
        })
        .eq("id", str(doc_id))
        .execute()
    )
    if not doc.data:
        raise HTTPException(status_code=404, detail="Document not found")

    target_user_id = doc.data[0]["user_id"]
    supabase.table("users").update({"verification_status": "pending"}).eq("id", target_user_id).execute()

    doc_type = doc.data[0].get("doc_type", "document")
    _notify(target_user_id, "kyc_document_rejected", {
        "doc_id": str(doc_id),
        "doc_type": doc_type,
        "reason": body.reason,
        "message": f"Your {doc_type.replace('_', ' ')} was rejected: {body.reason}",
    })

    return ApprovalResponse(
        status="rejected",
        message=f"Document rejected: {body.reason}",
        user_id=target_user_id,
    )

class MentorOnboardRequest(BaseModel):
    name: str
    email: str
    password: str
    photo_url: Optional[str] = None
    headline: Optional[str] = None
    skill_tags: list[str] = []


class MentorOnboardResponse(BaseModel):
    id: UUID
    name: str
    email: str
    role: str
    verification_status: str
    photo_url: Optional[str] = None
    headline: Optional[str] = None
    skill_tags: list[str] = []


def _resolve_or_create_skill_tags(tag_names: list[str]) -> list[dict]:
    cleaned = []
    seen_lower = set()
    for raw in tag_names:
        name = (raw or "").strip()
        if not name or name.lower() in seen_lower:
            continue
        seen_lower.add(name.lower())
        cleaned.append(name)

    if not cleaned:
        return []

    existing = (
        supabase.table("skill_tags")
        .select("id, name")
        .execute()
    )
    existing_rows = existing.data or []
    by_lower = {row["name"].strip().lower(): row for row in existing_rows}

    resolved = []
    for name in cleaned:
        found = by_lower.get(name.lower())
        if found:
            resolved.append(found)
            continue
        try:
            created = supabase.table("skill_tags").insert({"name": name}).execute()
        except Exception:
            refetch = (
                supabase.table("skill_tags")
                .select("id, name")
                .ilike("name", name)
                .maybe_single()
                .execute()
            )
            if refetch and refetch.data:
                resolved.append(refetch.data)
            continue
        if created.data:
            new_row = created.data[0]
            by_lower[new_row["name"].strip().lower()] = new_row
            resolved.append(new_row)

    return resolved


@router.post("/onboard/mentor", response_model=MentorOnboardResponse)
def onboard_mentor(
    body: MentorOnboardRequest,
    admin_user: CurrentUser = Depends(require_role("admin")),
):
    if len(body.password) < 6:
        raise HTTPException(status_code=422, detail="Password must be at least 6 characters.")
    if "@" not in body.email or "." not in body.email:
        raise HTTPException(status_code=422, detail="Email looks invalid.")

    try:
        auth_result = supabase.auth.admin.create_user({
            "email": body.email,
            "password": body.password,
            "email_confirm": True,
            "user_metadata": {"name": body.name, "role": "mentor"},
        })
    except Exception as e:
        msg = str(e)
        if "already been registered" in msg or "already registered" in msg or "duplicate" in msg.lower():
            raise HTTPException(status_code=409, detail=f"A user with email '{body.email}' already exists.")
        raise HTTPException(status_code=500, detail=f"Failed to create auth user: {msg}")

    if not auth_result or not auth_result.user:
        raise HTTPException(status_code=500, detail="Failed to create auth user: no user returned by Supabase.")

    new_user_id = auth_result.user.id

    try:
        user_row = (
            supabase.table("users")
            .upsert({
                "id": new_user_id,
                "name": body.name,
                "email": body.email,
                "role": "mentor",
                "verification_status": "pending",
                "photo_url": body.photo_url,
                "headline": body.headline,
            })
            .execute()
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Auth user created, but failed to create profile row: {e}")

    if not user_row.data:
        raise HTTPException(status_code=500, detail="Auth user created, but profile insert returned no data (check RLS/service key permissions).")

    tag_rows = _resolve_or_create_skill_tags(body.skill_tags)
    linked_names = []
    for tag in tag_rows:
        try:
            supabase.table("mentor_skills").insert({
                "mentor_id": new_user_id,
                "skill_tag_id": tag["id"],
            }).execute()
            linked_names.append(tag["name"])
        except Exception:
            pass

    response = MentorOnboardResponse(
        **user_row.data[0],
        skill_tags=linked_names,
    )
    return response


class UserSummaryResponse(BaseModel):
    id: UUID
    name: str
    email: str
    role: str
    verification_status: str
    photo_url: Optional[str] = None
    headline: Optional[str] = None


@router.get("/users", response_model=list[UserSummaryResponse])
def list_users(
    role: Optional[str] = None,
    verification_status: Optional[str] = None,
    search: Optional[str] = None,
    admin_user: CurrentUser = Depends(require_role("admin")),
):
    """
    Admin only: the real user directory — founders, mentors, and investors
    (and other admins) in one list, with role/verification filters for the
    main menu, and an optional name/email search.
    """
    query = supabase.table("users").select(
        "id, name, email, role, verification_status, photo_url, headline"
    )
    if role:
        query = query.eq("role", role)
    if verification_status:
        query = query.eq("verification_status", verification_status)
    if search:
        like = f"%{search}%"
        query = query.or_(f"name.ilike.{like},email.ilike.{like}")

    result = query.order("name").limit(200).execute()
    return [UserSummaryResponse(**row) for row in (result.data or [])]


class AssignedPersonSummary(BaseModel):
    id: UUID
    name: str


class UserOverviewResponse(BaseModel):
    id: UUID
    name: str
    email: str
    role: str
    verification_status: str
    photo_url: Optional[str] = None
    headline: Optional[str] = None
    # founder-specific
    startup_name: Optional[str] = None
    idea_summary: Optional[str] = None
    stage: Optional[str] = None
    sector: Optional[str] = None
    execution_score: Optional[float] = None
    open_skill_gaps: Optional[int] = None
    assigned_mentor_count: Optional[int] = None
    assigned_mentors: Optional[list[AssignedPersonSummary]] = None
    sessions_completed: Optional[int] = None
    # mentor-specific
    skill_tags: Optional[list[str]] = None
    assigned_founder_count: Optional[int] = None
    assigned_founders: Optional[list[AssignedPersonSummary]] = None
    sessions_hosted: Optional[int] = None
    # investor-specific
    interests_logged: Optional[int] = None
    connections_accepted: Optional[int] = None


@router.get("/users/{user_id}", response_model=UserOverviewResponse)
def get_user_overview(
    user_id: UUID,
    admin_user: CurrentUser = Depends(require_role("admin")),
):
    """
    Admin only: profile-overview detail shown when clicking into a user
    from the directory — pulls in role-specific data so the admin sees the
    whole picture (startup, skills, activity counts) in one place.
    """
    uid = str(user_id)
    base = (
        supabase.table("users")
        .select("id, name, email, role, verification_status, photo_url, headline")
        .eq("id", uid)
        .maybe_single()
        .execute()
    )
    if not base or not base.data:
        raise HTTPException(status_code=404, detail="User not found")

    data = dict(base.data)
    role = data["role"]

    if role == "founder":
        fp = (
            supabase.table("founder_profiles")
            .select("startup_name, idea_summary, stage, sector, execution_score")
            .eq("user_id", uid)
            .maybe_single()
            .execute()
        )
        if fp and fp.data:
            data.update(fp.data)

        gaps = (
            supabase.table("founder_skill_gap_requests")
            .select("id", count="exact")
            .eq("founder_id", uid)
            .eq("status", "open")
            .execute()
        )
        data["open_skill_gaps"] = gaps.count or 0

        assignments = (
            supabase.table("mentor_assignments")
            .select("mentor_id")
            .eq("founder_id", uid)
            .eq("status", "active")
            .execute()
        )
        mentor_ids = [row["mentor_id"] for row in (assignments.data or [])]
        data["assigned_mentor_count"] = len(mentor_ids)
        if mentor_ids:
            mentors = (
                supabase.table("users").select("id, name").in_("id", mentor_ids).execute()
            )
            data["assigned_mentors"] = [
                {"id": m["id"], "name": m.get("name") or "Unnamed mentor"}
                for m in (mentors.data or [])
            ]
        else:
            data["assigned_mentors"] = []

        sessions = (
            supabase.table("sessions")
            .select("id", count="exact")
            .eq("founder_id", uid)
            .eq("status", "completed")
            .execute()
        )
        data["sessions_completed"] = sessions.count or 0

    elif role == "mentor":
        skills = (
            supabase.table("mentor_skills")
            .select("skill_tags(name)")
            .eq("mentor_id", uid)
            .execute()
        )
        data["skill_tags"] = [
            row["skill_tags"]["name"]
            for row in (skills.data or [])
            if row.get("skill_tags")
        ]

        assignments = (
            supabase.table("mentor_assignments")
            .select("founder_id")
            .eq("mentor_id", uid)
            .eq("status", "active")
            .execute()
        )
        founder_ids = [row["founder_id"] for row in (assignments.data or [])]
        data["assigned_founder_count"] = len(founder_ids)
        if founder_ids:
            founders = (
                supabase.table("users").select("id, name").in_("id", founder_ids).execute()
            )
            data["assigned_founders"] = [
                {"id": f["id"], "name": f.get("name") or "Unnamed founder"}
                for f in (founders.data or [])
            ]
        else:
            data["assigned_founders"] = []

        sessions = (
            supabase.table("sessions")
            .select("id", count="exact")
            .eq("mentor_id", uid)
            .eq("status", "completed")
            .execute()
        )
        data["sessions_hosted"] = sessions.count or 0

    elif role == "investor":
        interests = (
            supabase.table("investor_interests")
            .select("id", count="exact")
            .eq("investor_id", uid)
            .execute()
        )
        data["interests_logged"] = interests.count or 0

        connections = (
            supabase.table("connection_requests")
            .select("id", count="exact")
            .eq("investor_id", uid)
            .eq("status", "accepted")
            .execute()
        )
        data["connections_accepted"] = connections.count or 0

    return UserOverviewResponse(**data)


class SkillGapListResponse(BaseModel):
    id: UUID
    founder_id: UUID
    founder_name: str
    skill_tag_id: UUID
    skill_tag_name: str
    description: str
    status: str


@router.get("/skill-gaps", response_model=list[SkillGapListResponse])
def list_skill_gap_requests(
    status: Optional[str] = "open",
    admin_user: CurrentUser = Depends(require_role("admin")),
):
    """
    Admin only: skill-gap requests with the requesting founder's name and
    the skill tag's name resolved — powers MentorRequestsPage's Section A.
    """
    query = supabase.table("founder_skill_gap_requests").select(
        "id, founder_id, skill_tag_id, description, status, "
        "users!founder_skill_gap_requests_founder_id_fkey(name), "
        "skill_tags(name)"
    )
    if status:
        query = query.eq("status", status)

    result = query.limit(100).execute()
    out = []
    for row in result.data or []:
        out.append(
            SkillGapListResponse(
                id=row["id"],
                founder_id=row["founder_id"],
                founder_name=(row.get("users") or {}).get("name", "Unknown founder"),
                skill_tag_id=row["skill_tag_id"],
                skill_tag_name=(row.get("skill_tags") or {}).get("name", "Unknown skill"),
                description=row["description"],
                status=row["status"],
            )
        )
    return out

class VerifiedMentorResponse(BaseModel):
    id: UUID
    name: str
    headline: Optional[str] = None
    skill_tags: list[str] = []
    active_load: int


@router.get("/mentors/verified", response_model=list[VerifiedMentorResponse])
def list_verified_mentors(
    admin_user: CurrentUser = Depends(require_role("admin")),
):
    """
    Admin only: mentors eligible for manual assignment. Only verification_status
    = 'verified' — same gate matching_service.py already applies to auto-match,
    kept consistent here so a pending mentor never becomes assignable through
    either path.
    """
    mentors = (
        supabase.table("users")
        .select("id, name, headline")
        .eq("role", "mentor")
        .eq("verification_status", "verified")
        .order("name")
        .execute()
    )
    rows = mentors.data or []
    if not rows:
        return []

    mentor_ids = [r["id"] for r in rows]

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

    active = (
        supabase.table("mentor_assignments")
        .select("mentor_id")
        .eq("status", "active")
        .in_("mentor_id", mentor_ids)
        .execute()
    )
    load_by_mentor: dict[str, int] = {}
    for row in active.data or []:
        load_by_mentor[row["mentor_id"]] = load_by_mentor.get(row["mentor_id"], 0) + 1

    return [
        VerifiedMentorResponse(
            id=r["id"],
            name=r.get("name") or "Unnamed mentor",
            headline=r.get("headline"),
            skill_tags=skills_by_mentor.get(r["id"], []),
            active_load=load_by_mentor.get(r["id"], 0),
        )
        for r in rows
    ]


class ManualAssignRequest(BaseModel):
    mentor_id: UUID


class ManualAssignResponse(BaseModel):
    assignment_id: UUID
    gap_request_id: UUID
    founder_id: UUID
    mentor_id: UUID
    status: str


@router.post("/skill-gaps/{gap_id}/assign", response_model=ManualAssignResponse)
def assign_mentor_to_gap(
    gap_id: UUID,
    body: ManualAssignRequest,
    admin_user: CurrentUser = Depends(require_role("admin")),
):
    gap_id_str = str(gap_id)
    mentor_id_str = str(body.mentor_id)

    gap = (
        supabase.table("founder_skill_gap_requests")
        .select("id, founder_id, status")
        .eq("id", gap_id_str)
        .maybe_single()
        .execute()
    )
    if not gap or not gap.data:
        raise HTTPException(status_code=404, detail="Skill gap request not found")
    if gap.data["status"] != "open":
        raise HTTPException(status_code=409, detail="Skill gap request is not open")

    founder_id = gap.data["founder_id"]

    mentor_check = (
        supabase.table("users")
        .select("id")
        .eq("id", mentor_id_str)
        .eq("role", "mentor")
        .eq("verification_status", "verified")
        .maybe_single()
        .execute()
    )
    if not mentor_check or not mentor_check.data:
        raise HTTPException(status_code=400, detail="mentor_id is not a verified mentor")

    dup = (
        supabase.table("mentor_assignments")
        .select("id")
        .eq("founder_id", founder_id)
        .eq("mentor_id", mentor_id_str)
        .eq("status", "active")
        .execute()
    )
    if dup.data:
        raise HTTPException(status_code=409, detail="This mentor is already assigned to this founder")

    assignment = (
        supabase.table("mentor_assignments")
        .insert({
            "founder_id": founder_id,
            "mentor_id": mentor_id_str,
            "status": "active",
            "source": "admin_manual",
        })
        .execute()
    )
    if not assignment.data:
        raise HTTPException(status_code=500, detail="Failed to create mentor assignment")

    supabase.table("founder_skill_gap_requests").update({"status": "claimed"}).eq(
        "id", gap_id_str
    ).execute()

    created = assignment.data[0]
    return ManualAssignResponse(
        assignment_id=created["id"],
        gap_request_id=gap_id,
        founder_id=founder_id,
        mentor_id=body.mentor_id,
        status=created["status"],
    )


class ActiveAssignmentResponse(BaseModel):
    id: UUID
    founder_id: UUID
    founder_name: str
    mentor_id: UUID
    mentor_name: str
    source: Optional[str] = None


@router.get("/mentor-assignments/active", response_model=list[ActiveAssignmentResponse])
def list_active_assignments(
    admin_user: CurrentUser = Depends(require_role("admin")),
):
    """Admin only: every currently-active mentor<->founder pairing, for MentorRequestsPage Section B."""
    assignments = (
        supabase.table("mentor_assignments")
        .select("id, founder_id, mentor_id, source")
        .eq("status", "active")
        .order("id", desc=True)
        .limit(200)
        .execute()
    )
    rows = assignments.data or []
    if not rows:
        return []

    user_ids = list({r["founder_id"] for r in rows} | {r["mentor_id"] for r in rows})
    users_res = supabase.table("users").select("id, name").in_("id", user_ids).execute()
    name_by_id = {u["id"]: u.get("name") or "Unnamed" for u in (users_res.data or [])}

    return [
        ActiveAssignmentResponse(
            id=r["id"],
            founder_id=r["founder_id"],
            founder_name=name_by_id.get(r["founder_id"], "Unknown founder"),
            mentor_id=r["mentor_id"],
            mentor_name=name_by_id.get(r["mentor_id"], "Unknown mentor"),
            source=r.get("source"),
        )
        for r in rows
    ]


class AnalyticsResponse(BaseModel):
    users_by_role: dict[str, int]
    users_by_verification: dict[str, int]
    applications_by_status: dict[str, int]
    connections_by_status: dict[str, int]
    interests_by_status: dict[str, int]
    skill_gaps_by_status: dict[str, int]
    sessions_total: int
    sessions_completed: int
    sessions_scheduled: int
    average_founder_rating: Optional[float] = None
    average_execution_score: Optional[float] = None
    active_mentor_assignments: int


def _count_grouped(table: str, column: str) -> dict[str, int]:
    """
    Tally rows by whatever values actually live in `column` — instead of
    filtering with a guessed list of enum labels (e.g. eq(column, "pending")).
    Several status columns here are Postgres enums whose exact member names
    don't match the obvious guess (application_status doesn't include
    "pending", for example), so hardcoding labels breaks the moment the
    real schema differs. Reading the column and counting in Python works
    for any enum's actual values without needing to know them in advance.
    """
    result = supabase.table(table).select(column).execute()
    counts: dict[str, int] = {}
    for row in result.data or []:
        value = row.get(column)
        if value is None:
            continue
        counts[value] = counts.get(value, 0) + 1
    return counts


@router.get("/analytics", response_model=AnalyticsResponse)
def get_analytics(
    admin_user: CurrentUser = Depends(require_role("admin")),
):
    """
    Admin only: live, database-backed analytics for every user type
    (founders, mentors, investors) — no dummy/placeholder numbers.
    """
    users_by_role = _count_grouped("users", "role")
    users_by_verification = _count_grouped("users", "verification_status")
    applications_by_status = _count_grouped("program_applications", "status")
    connections_by_status = _count_grouped("connection_requests", "status")
    interests_by_status = _count_grouped("investor_interests", "status")
    skill_gaps_by_status = _count_grouped("founder_skill_gap_requests", "status")

    sessions_by_status = _count_grouped("sessions", "status")
    sessions_total = sum(sessions_by_status.values())
    sessions_completed = sessions_by_status.get("completed", 0)
    sessions_scheduled = sessions_by_status.get("scheduled", 0)

    ratings = (
        supabase.table("session_outcomes")
        .select("founder_rating")
        .not_.is_("founder_rating", "null")
        .execute()
    )
    rating_values = [r["founder_rating"] for r in (ratings.data or []) if r.get("founder_rating") is not None]
    average_founder_rating = round(sum(rating_values) / len(rating_values), 2) if rating_values else None

    scores = (
        supabase.table("founder_profiles")
        .select("execution_score")
        .not_.is_("execution_score", "null")
        .execute()
    )
    score_values = [s["execution_score"] for s in (scores.data or []) if s.get("execution_score") is not None]
    average_execution_score = round(sum(score_values) / len(score_values), 2) if score_values else None

    assignments_by_status = _count_grouped("mentor_assignments", "status")
    active_mentor_assignments = assignments_by_status.get("active", 0)

    return AnalyticsResponse(
        users_by_role=users_by_role,
        users_by_verification=users_by_verification,
        applications_by_status=applications_by_status,
        connections_by_status=connections_by_status,
        interests_by_status=interests_by_status,
        skill_gaps_by_status=skill_gaps_by_status,
        sessions_total=sessions_total,
        sessions_completed=sessions_completed,
        sessions_scheduled=sessions_scheduled,
        average_founder_rating=average_founder_rating,
        average_execution_score=average_execution_score,
        active_mentor_assignments=active_mentor_assignments,
    )