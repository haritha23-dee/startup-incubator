from uuid import UUID
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.core.supabase_client import supabase
from app.dependencies.auth import CurrentUser, get_current_user

router = APIRouter(prefix="/notifications", tags=["Notifications"])


class NotificationResponse(BaseModel):
    id: UUID
    user_id: UUID
    type: str
    payload: Optional[dict] = None
    is_read: bool


@router.get("/me", response_model=list[NotificationResponse])
def my_notifications(
    unread_only: bool = False,
    user: CurrentUser = Depends(get_current_user),
):
    query = (
        supabase.table("notifications")
        .select("id, user_id, type, payload, is_read")
        .eq("user_id", user.id)
    )
    if unread_only:
        query = query.eq("is_read", False)

    result = query.order("created_at", desc=True).limit(50).execute()
    return [NotificationResponse(**row) for row in (result.data or [])]


@router.patch("/{notification_id}/read", response_model=NotificationResponse)
def mark_as_read(
    notification_id: UUID,
    user: CurrentUser = Depends(get_current_user),
):
    result = (
        supabase.table("notifications")
        .update({"is_read": True})
        .eq("id", str(notification_id))
        .eq("user_id", user.id)  # ownership check
        .execute()
    )
    if not result.data:
        raise HTTPException(status_code=404, detail="Notification not found or not yours")
    return NotificationResponse(**result.data[0])