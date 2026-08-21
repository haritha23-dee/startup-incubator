from uuid import UUID
from typing import Optional

from pydantic import BaseModel, Field, ConfigDict


class ExecutionScoreResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    founder_id: UUID
    execution_score: float = Field(..., ge=0, le=100)
    milestones_total: int = Field(..., ge=0)
    milestones_done: int = Field(..., ge=0)
    sessions_completed: int = Field(..., ge=0)


class MatchRequest(BaseModel):
    gap_request_id: UUID


class MatchResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    assignment_id: UUID
    gap_request_id: UUID
    founder_id: UUID
    mentor_id: UUID
    status: str = Field(..., description="Resulting mentor_assignments.status")


class GatedDeckRequest(BaseModel):
    idea_id: UUID
    investor_id: UUID


class GatedDeckResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    idea_id: UUID
    founder_id: UUID
    full_deck_url: str
    nda_summary: str | None = None
