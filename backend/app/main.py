from app.routers import mentors
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routers import (
    admin, matching, scoring, decks, profiles, investors, sessions, ideas,
    founders, connections, notifications, applications, documents,
    verification, cohorts, mentors, investor_sessions, 
)

import logging
from fastapi import Request
from fastapi.responses import JSONResponse

from app.routers import documents

app = FastAPI(title="Startup Incubator Portal API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.frontend_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(admin.router)
app.include_router(matching.router)
app.include_router(scoring.router)
app.include_router(decks.router)
app.include_router(profiles.router)
app.include_router(investors.router)
app.include_router(sessions.router)
app.include_router(ideas.router)
app.include_router(founders.router)
app.include_router(connections.router)
app.include_router(notifications.router)
app.include_router(applications.router)
app.include_router(documents.router)
app.include_router(verification.router)
app.include_router(cohorts.router)
app.include_router(mentors.router)
app.include_router(investor_sessions.router)

logger = logging.getLogger("uvicorn.error")

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "Something went wrong. Please try again."},
    )

@app.get("/health")
def health():
    return {"status": "ok"}