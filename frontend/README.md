# Startup Incubator Portal — Frontend

React + Vite + Tailwind frontend for the Startup Incubator Portal, wired to
a live FastAPI backend (Supabase Postgres + Auth + Storage). No mocked auth,
role logic, or data — every dashboard calls the real API.

## Stack

- React 18 + Vite
- Tailwind CSS (theme via CSS variables + `data-theme` on `<html>`)
- React Router
- TanStack Query for data fetching/caching
- Supabase JS client (auth + Realtime + Storage), used directly — never proxied
- Axios wrapper that injects the Supabase JWT as `Authorization: Bearer`

## Setup

```bash
npm install
cp .env.example .env
# fill in VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_API_BASE_URL
npm run dev
```

The dev server runs on **http://localhost:5173** by default — matches the
backend's `FRONTEND_ORIGINS` default and the CORS config already set up in
`app/core/config.py`.

## Auth flow

1. Login/signup hit Supabase Auth directly (email+password, email OTP,
   Google OAuth). See `src/pages/auth/`.
2. `AuthContext` (`src/auth/AuthContext.jsx`) holds the session and fetches
   `GET /profiles/me` on load/auth-change to get `role` + `verification_status`.
3. Every API call goes through `src/api/client.js`, which attaches the
   current Supabase access token as a Bearer header.
4. `ProtectedRoute` (`src/auth/ProtectedRoute.jsx`) gates routes by
   session → role → verification status, redirecting to
   `/pending-verification` proactively rather than waiting on a 403.

## Structure

```
src/
├── api/            one file per FastAPI router (ideas, sessions, connections, ...)
├── auth/           supabaseClient, AuthContext, useAuth, ProtectedRoute
├── theme/          ThemeContext (dark default, toggled via data-theme)
├── components/
│   ├── layout/     Navbar, Sidebar, DashboardLayout, AuthLayout, ThemeToggle
│   ├── ui/         Button, Card, Input, Select, Textarea, Modal, Badge, ...
│   └── notifications/  NotificationBell (poll + Supabase Realtime)
├── hooks/          useRole, useNotifications
├── pages/
│   ├── auth/       Login, Signup, VerifyOtp, PendingVerification
│   ├── founder/    Dashboard, MyIdea, SkillGapRequest, Sessions, Connections, Applications, Documents
│   ├── mentor/     Dashboard, AssignedFounders, SessionOutcome
│   ├── investor/   Dashboard, BrowseIdeas, IdeaDetail, Interests, Connections
│   ├── admin/      Dashboard, KycQueue, ApplicationsQueue, OnboardMentor, Users
│   └── shared/     Landing, Profile, NotFound
└── routes/         AppRoutes.jsx (role-gated route tree), HomeRoute, RoleRedirect
```

## Known backend gaps

A few dashboard pages are fully wired to the API but work by manual ID entry
because the corresponding **list** endpoint doesn't exist yet on the backend:

- **Admin → KYC queue**: no `GET` to list pending verification documents
  (only `POST /admin/kyc/{doc_id}/approve|reject`).
- **Admin → Users**: no user-listing endpoint — this page exposes the two
  admin actions that do exist instead (`POST /matchmaking/.../match` and
  `POST /founders/{id}/execution-score/recalculate`).
- **Mentor → Assigned founders**: no `GET` for a mentor's own founder list
  (`matching.py` only handles the admin-triggered match).
- **Investor → My interests**: no `GET` to list an investor's logged
  interests (only `POST .../interests` and `POST .../interests/{id}/pass`).

Add the corresponding `GET` routes and each of these pages can swap its
manual-ID form for a real list/table with almost no other changes.

## Supabase Storage

- `profile_photos` (public) — used for mentor onboarding photos.
- `secure_docs` (private) — founder document uploads use
  `supabase.storage.from('secure_docs').upload(...)` then a signed URL,
  saved via `POST /documents`.
