# Startup Incubator Portal — Combined Project

This is your `frontend` and `backend` merged into one project, both wired to the
**same Supabase database**. No code was rewritten — the two apps were already built
to talk to each other, they just weren't sitting in one folder with matching
`.env` files. That's fixed now.

```
combined/
├── backend/      FastAPI (Python) — talks to Supabase with the SERVICE ROLE key
├── frontend/     React + Vite — talks to FastAPI (axios) and to Supabase Auth directly
└── docker-compose.yml
```

## How the three pieces connect

```
 React (frontend)                FastAPI (backend)              Supabase (database)
 ┌───────────────────┐           ┌───────────────────┐          ┌───────────────────┐
 │ supabaseClient.js  │──login──▶│                    │          │  Postgres DB       │
 │ (VITE_SUPABASE_*)  │          │                    │          │  Auth              │
 │                    │  JWT     │  supabase_client.py│─service─▶│  Storage           │
 │ api/client.js      │─token───▶│  (SUPABASE_*)      │  role    │                    │
 │ (axios, sends      │  in      │                    │  key     │                    │
 │  Bearer token)     │  header  │  verifies JWT,      │          │                    │
 └───────────────────┘          │  then queries DB    │          │                    │
                                  └───────────────────┘          └───────────────────┘
```

1. **Login happens in the browser**, directly against Supabase, using the
   frontend's *anon* key (`frontend/.env`). Supabase returns a JWT.
2. **Every API call from the frontend** (`src/api/client.js`) automatically attaches
   that JWT as `Authorization: Bearer <token>` and sends it to the FastAPI backend
   at `VITE_API_BASE_URL`.
3. **The backend verifies that JWT** (`app/dependencies/auth.py`) and then talks to
   the *same* Supabase project using its powerful *service role* key
   (`backend/.env`) to actually read/write the database.
4. **CORS** on the backend (`FRONTEND_ORIGINS` in `backend/.env`) allows requests
   from the frontend's origin.

So the "database" is not a local container you need to spin up — it's your hosted
Supabase project. Both `.env` files already point at the same one:
`https://mqcvythjhyppzprxverb.supabase.co`.

## One thing you still need to fill in

`frontend/.env` needs your Supabase **anon/public** key (not the service role key —
that one stays server-side only, in `backend/.env`). Get it from:

Supabase Dashboard → your project → Project Settings → API → `anon` `public` key

Paste it into `frontend/.env`:
```
VITE_SUPABASE_ANON_KEY=paste_your_anon_public_key_here
```

## Running it

### Option A — Docker (recommended, one command)
```bash
docker compose up --build
```
- Backend → http://localhost:8000
- Frontend → http://localhost:5173

### Option B — Manually, two terminals
```bash
# Terminal 1 — backend
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Terminal 2 — frontend
cd frontend
npm install
npm run dev
```

Then open http://localhost:5173. Sign up / log in — that hits Supabase Auth
directly; everything after that (ideas, applications, sessions, matching, etc.)
flows frontend → backend → Supabase.

## Security note

`backend/.env` in this bundle already has real, live Supabase credentials
(service role key) from your uploaded project. Don't commit this folder to a
public GitHub repo or share the zip publicly — rotate the key in Supabase if it
ever leaks.
