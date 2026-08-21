import logging
from collections import Counter
from uuid import UUID

from fastapi import HTTPException

from app.core.supabase_client import supabase
from app.models.schemas import MatchResponse

logger = logging.getLogger("uvicorn.error")


def match_mentor_to_gap(gap_request_id: UUID) -> MatchResponse:
    gap_id_str = str(gap_request_id)

    gap_request = (
        supabase.table("founder_skill_gap_requests")
        .select("id, founder_id, status")
        .eq("id", gap_id_str)
        .maybe_single()
        .execute()
    )
    if not gap_request or not gap_request.data:
        raise HTTPException(status_code=404, detail="Skill gap request not found")

    gap_data = gap_request.data
    if gap_data["status"] != "open":
        raise HTTPException(status_code=409, detail="Skill gap request is not open")

    founder_id = gap_data["founder_id"]

    verified_mentors = (
        supabase.table("users")
        .select("id")
        .eq("role", "mentor")
        .eq("verification_status", "verified")
        .execute()
    )
    mentor_ids = {row["id"] for row in (verified_mentors.data or [])}
    if not mentor_ids:
        raise HTTPException(status_code=404, detail="No verified mentors available")

    active_assignments = (
        supabase.table("mentor_assignments")
        .select("mentor_id, founder_id")
        .eq("status", "active")
        .execute()
    )
    assignment_rows = active_assignments.data or []

    already_assigned_to_founder = {
        row["mentor_id"] for row in assignment_rows if row["founder_id"] == founder_id
    }
    candidate_ids = mentor_ids - already_assigned_to_founder
    if not candidate_ids:
        raise HTTPException(status_code=404, detail="No eligible mentor available for this founder")

    load = Counter(row["mentor_id"] for row in assignment_rows if row["mentor_id"] in candidate_ids)
    for mentor_id in candidate_ids:
        load.setdefault(mentor_id, 0)

    chosen_mentor_id = min(candidate_ids, key=lambda mid: load[mid])

    assignment = (
        supabase.table("mentor_assignments")
        .insert(
            {
                "founder_id": founder_id,
                "mentor_id": chosen_mentor_id,
                "status": "active",
                "source": "auto_match",
            }
        )
        .execute()
    )
    if not assignment.data:
        raise HTTPException(status_code=500, detail="Failed to create mentor assignment")

    supabase.table("founder_skill_gap_requests").update({"status": "claimed"}).eq(
        "id", gap_id_str
    ).execute()

    created = assignment.data[0]

    try:
        mentor = (
            supabase.table("users").select("name").eq("id", chosen_mentor_id).maybe_single().execute()
        )
        mentor_name = (mentor.data or {}).get("name", "A mentor") if mentor else "A mentor"
        supabase.table("notifications").insert({
            "user_id": str(founder_id),
            "type": "mentor_matched",
            "payload": {
                "assignment_id": str(created["id"]),
                "gap_request_id": gap_id_str,
                "mentor_id": str(chosen_mentor_id),
                "mentor_name": mentor_name,
                "message": f"You've been matched with mentor {mentor_name}.",
            },
        }).execute()
    except Exception:
        logger.exception("Failed to insert mentor_matched notification for founder %s", founder_id)

    return MatchResponse(
        assignment_id=created["id"],
        gap_request_id=gap_request_id,
        founder_id=founder_id,
        mentor_id=chosen_mentor_id,
        status=created["status"],
    )
