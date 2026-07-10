"""
RoadLens AI — FastAPI Application Entry Point
"""

import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.api.router import api_router
from app.core.config import settings
from app.db.session import engine, Base


# ─── Rate limiter ─────────────────────────────────
limiter = Limiter(key_func=get_remote_address, default_limits=["200/minute"])


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create upload directories
    for subdir in ["scans", "complaints", "documents"]:
        Path(settings.UPLOAD_DIR).joinpath(subdir).mkdir(parents=True, exist_ok=True)

    # Create all DB tables on startup (use Alembic in production)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    print(f"[OK]  RoadLens AI v{settings.APP_VERSION} started")
    print(f"[REGION]  Region: {settings.DEFAULT_REGION}, {settings.DEFAULT_STATE}")
    print(f"[AI]  AI Provider: {settings.AI_PROVIDER} / {settings.AI_MODEL}")
    yield

    # Cleanup
    await engine.dispose()
    print("[SHUTDOWN]  RoadLens AI shut down")


# ─── App factory ─────────────────────────────────
def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description=(
            "AI-powered civic intelligence platform that detects recurring road failures, "
            "exposes accountability gaps, and routes infrastructure complaints to the correct authorities."
        ),
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    # ── Middleware ────────────────────────────────
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_middleware(GZipMiddleware, minimum_size=1000)

    # ── Rate limiting ─────────────────────────────
    app.state.limiter = limiter
    app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

    # ── Global exception handler ──────────────────
    @app.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception):
        if settings.DEBUG:
            raise exc
        return JSONResponse(
            status_code=500,
            content={"detail": "Internal server error. Please try again."},
        )

    # ── Routes ────────────────────────────────────
    app.include_router(api_router)

    # ── Static files (uploaded images) ───────────
    uploads_path = Path(settings.UPLOAD_DIR)
    uploads_path.mkdir(parents=True, exist_ok=True)
    app.mount("/uploads", StaticFiles(directory=str(uploads_path)), name="uploads")

    # ── Health check ──────────────────────────────
    @app.get("/health", tags=["Health"])
    async def health():
        return {
            "status": "ok",
            "app": settings.APP_NAME,
            "version": settings.APP_VERSION,
            "region": settings.DEFAULT_REGION,
        }

    return app


app = create_app()
