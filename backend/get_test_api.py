from supabase import create_client
 
SUPABASE_URL = "https://mqcvythjhyppzprxverb.supabase.co"
SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1xY3Z5dGhqaHlwcHpwcnh2ZXJiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU3NTM1MjksImV4cCI6MjEwMTMyOTUyOX0.mIC3gtcGn4bWdgZuwgMzsDDiiir_BlrDq3WWlhzmx40"  # NOT the service role key
 
TEST_EMAIL = "gate.test.mentor@example.com"
TEST_PASSWORD = "TempPass123!"

client = create_client(SUPABASE_URL, SUPABASE_ANON_KEY)
 
session = client.auth.sign_in_with_password(
    {"email": TEST_EMAIL, "password": TEST_PASSWORD}
)
 
print("\naccess_token (paste into Swagger, prefixed with 'Bearer '):\n")
print(session.session.access_token)
print("\nrefresh_token (only needed if you want to refresh later):\n")
print(session.session.refresh_token)
 