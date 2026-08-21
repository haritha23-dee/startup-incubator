from supabase import create_client, Client
from app.core.config import settings
import httpx

supabase: Client = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY)

_old_session = supabase.postgrest.session
supabase.postgrest.session = httpx.Client(
    base_url=_old_session.base_url,
    headers=_old_session.headers,
    timeout=_old_session.timeout,
    follow_redirects=True,
    http2=False,
    transport=httpx.HTTPTransport(retries=2),
)
_old_session.close()