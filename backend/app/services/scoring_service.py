from uuid import UUID

from fastapi import HTTPException

from app.core.config import settings
from app.core.supabase_client import supabase
from app.models.schemas import ExecutionScoreResponse


def recalculate_execution_score(founder_id: UUID) -> ExecutionScoreResponse:
    founder_id_str = str(founder_id)

    profile = (
        supabase.table("founder_profiles")
        .select("user_id")
        .eq("user_id", founder_id_str)
        .maybe_single()
        .execute()
    )
    if not profile or not profile.data:
        raise HTTPException(status_code=404, detail="Founder profile not found")

    milestones = (
        supabase.table("milestones")
        .select("status")
        .eq("founder_id", founder_id_str)
        .execute()
    )
    milestone_rows = milestones.data or []
    milestones_total = len(milestone_rows)
    milestones_done = sum(1 for m in milestone_rows if m["status"] == "done")
    milestone_ratio = (milestones_done / milestones_total) if milestones_total else 0.0

    sessions = (
        supabase.table("sessions")
        .select("status")
        .eq("founder_id", founder_id_str)
        .eq("status", "completed")
        .execute()
    )
    sessions_completed = len(sessions.data or [])
    session_ratio = min(sessions_completed / settings.SESSION_BENCHMARK, 1.0)

    score = round((milestone_ratio * 70) + (session_ratio * 30), 2)

    updated = (
        supabase.table("founder_profiles")
        .update({"execution_score": score})
        .eq("user_id", founder_id_str)
        .execute()
    )
    if not updated.data:
        raise HTTPException(status_code=500, detail="Failed to persist execution_score")

    return ExecutionScoreResponse(
        founder_id=founder_id,
        execution_score=score,
        milestones_total=milestones_total,
        milestones_done=milestones_done,
        sessions_completed=sessions_completed,
    )
