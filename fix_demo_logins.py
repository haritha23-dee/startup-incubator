from pathlib import Path
from supabase import create_client


def load_env(path: str) -> dict:
    env = {}
    p = Path(path)
    if p.exists():
        for line in p.read_text().splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"').strip("'")
    return env


env = load_env("backend/.env")
supabase = create_client(env["SUPABASE_URL"], env["SUPABASE_SERVICE_ROLE_KEY"])

DEMO_PASSWORD = "DemoPass123!"

DEMO_EMAILS = [
    "founder.ravi@demo.local",
    "founder.priya@demo.local",
    "founder.arjun@demo.local",
    "investor.lakshmi@demo.local",
    "investor.sanjay@demo.local",
    "mentor.deepa@demo.local",
    "mentor.karthik@demo.local",
    "admin.demo@demo.local",
]


def main():
    all_users = supabase.auth.admin.list_users()
    by_email = {u.email: u.id for u in all_users}

    for email in DEMO_EMAILS:
        user_id = by_email.get(email)
        if not user_id:
            print(f"  -> {email} NOT FOUND in this project -- run seed_dummy_data.py first")
            continue
        try:
            supabase.auth.admin.update_user_by_id(
                user_id,
                {"password": DEMO_PASSWORD, "email_confirm": True},
            )
            print(f"  -> {email} password reset + confirmed")
        except Exception as e:
            print(f"  -> {email} FAILED: {e}")

    print(f"\nDone. Login with any account above + password: {DEMO_PASSWORD}")


if __name__ == "__main__":
    main()