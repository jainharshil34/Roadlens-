"""
RoadLens AI — Complaint Routes
Module 4: AI Complaint Routing
"""

import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.models import User
from app.core.config import settings
from app.core.security import get_current_user_id, require_official
from app.db.session import get_db
from app.schemas.schemas import ComplaintCreate, ComplaintOut, ComplaintMineOut, ComplaintStatusUpdate
from app.services.complaint_service import (
    submit_complaint,
    get_complaint,
    update_complaint_status,
    list_complaints,
    list_user_complaints,
    get_complaint_stats,
)

router = APIRouter(prefix="/complaints", tags=["Complaints — Module 4"])


def _complaint_mine_out(complaint) -> ComplaintMineOut:
    data = ComplaintOut.model_validate(complaint).model_dump()
    data["road_name"] = complaint.road.name if complaint.road else None
    return ComplaintMineOut.model_validate(data)


@router.post("", response_model=ComplaintOut, status_code=201)
async def file_complaint(
    data: ComplaintCreate,
    db: AsyncSession = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    """
    Module 4 — AI Complaint Routing.
    Citizen submits a raw complaint in plain language.
    AI categorises it, generates a formal complaint, and routes to the correct authority.
    Returns reference number + routing details immediately.
    """
    return await submit_complaint(db, data, user_id=user_id)


@router.post("/guest", response_model=ComplaintOut, status_code=201)
async def file_complaint_guest(data: ComplaintCreate, db: AsyncSession = Depends(get_db)):
    """
    File a complaint without authentication.
    Allows citizens to report issues without creating an account.
    """
    return await submit_complaint(db, data, user_id=None)


@router.post("/with-image", response_model=ComplaintOut, status_code=201)
async def file_complaint_with_image(
    raw_description: str = Form(...),
    road_id: int | None = Form(None),
    latitude: float | None = Form(None),
    longitude: float | None = Form(None),
    image: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    """
    File a complaint with an evidence image attached.
    Image is saved; complaint is processed with AI routing.
    """
    if image.content_type not in ("image/jpeg", "image/png", "image/webp"):
        raise HTTPException(status_code=400, detail="Only JPEG/PNG/WEBP images accepted")

    content = await image.read()
    if len(content) > settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Image too large")

    upload_dir = Path(settings.UPLOAD_DIR) / "complaints"
    upload_dir.mkdir(parents=True, exist_ok=True)
    ext = Path(image.filename).suffix or ".jpg"
    filename = f"{uuid.uuid4()}{ext}"
    image_path = upload_dir / filename
    with open(image_path, "wb") as f:
        f.write(content)

    data = ComplaintCreate(
        raw_description=raw_description,
        road_id=road_id,
        latitude=latitude,
        longitude=longitude,
    )
    complaint = await submit_complaint(db, data, user_id=user_id)
    # Attach image path after creation
    complaint.image_path = str(image_path)
    await db.flush()
    await db.refresh(complaint)
    return complaint


@router.get("/stats")
async def complaint_stats(db: AsyncSession = Depends(get_db)):
    """Aggregate complaint statistics for the dashboard."""
    return await get_complaint_stats(db)


@router.get("/mine", response_model=list[ComplaintMineOut])
async def my_complaints(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, le=200),
    db: AsyncSession = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    """List complaints filed by the currently logged-in citizen."""
    complaints = await list_user_complaints(db, user_id, skip=skip, limit=limit)
    return [_complaint_mine_out(c) for c in complaints]


@router.get("", response_model=list[ComplaintMineOut])
async def list_all_complaints(
    road_id: int | None = Query(None),
    status: str | None = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, le=200),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_official),
):
    """List all complaints — engineers and admins only."""
    complaints = await list_complaints(db, road_id=road_id, status=status, skip=skip, limit=limit)
    return [_complaint_mine_out(c) for c in complaints]


@router.get("/{reference}", response_model=ComplaintOut)
async def get_complaint_by_reference(
    reference: str,
    db: AsyncSession = Depends(get_db),
):
    """
    Track a complaint by its reference number (e.g. RL-2025-04782).
    Citizens can use this to check status without logging in.
    """
    return await get_complaint(db, reference)


@router.patch("/{reference}/status", response_model=ComplaintOut)
async def update_status(
    reference: str,
    update: ComplaintStatusUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_official),
):
    """Update complaint status — engineers and admins only."""
    return await update_complaint_status(db, reference, update)
