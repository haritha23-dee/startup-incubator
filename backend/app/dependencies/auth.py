from fastapi import HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from postgrest.exceptions import APIError

from app.core.supabase_client import supabase

bearer_scheme = HTTPBearer(auto_error=True)


class CurrentUser:
    def __init__(self, id: str, role: str, verification_status: str):
        self.id = id
        self.role = role
        self.verification_status = verification_status


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> CurrentUser:
    token = credentials.credentials

    try:
        auth_response = supabase.auth.get_user(token)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    if not auth_response or not auth_response.user:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

    user_id = auth_response.user.id

    try:
        result = (
            supabase.table("users")
            .select("role, verification_status")
            .eq("id", user_id)
            .maybe_single()
            .execute()
        )
    except APIError as e:
        
        if str(e.code) == "204" or "Missing response" in str(e):
            raise HTTPException(
                status_code=404,
                detail="No profile found for this account yet. If you just signed up, "
                       "make sure you're using the same Supabase project everywhere "
                       "(frontend .env, backend .env, and where you ran schema.sql).",
            )
        raise HTTPException(status_code=500, detail="Unexpected database error")

    if not result or not result.data:
        raise HTTPException(status_code=404, detail="User record not found")

    return CurrentUser(
        id=user_id,
        role=result.data["role"],
        verification_status=result.data["verification_status"],
    )


def require_role(*allowed_roles: str, allow_unverified: bool = False):
    def checker(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if user.role not in allowed_roles:
            raise HTTPException(status_code=403, detail=f"Requires role in {allowed_roles}")
        
        if user.role != "admin" and not allow_unverified and user.verification_status != "verified":
            raise HTTPException(status_code=403, detail="Account not verified. Please await admin approval.")
            
        return user

    return checker