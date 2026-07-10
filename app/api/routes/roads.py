import os
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.security import get_current_user_id
from app.db.session import get_db
from app.schemas.schemas import RoadCreate, RoadOut, RoadDetail, RoadScanCreate, RoadScanOut
from app.services.road_service import (
    create_road, get_road, list_roads, process_road_scan
)

router = APIRouter(prefix="/roads", tags=["Roads — Module 1"])


@router.post("", response_model=RoadOut, status_code=201)
async def add_road(
    data: RoadCreate,
    db: AsyncSession = Depends(get_db),
    _: int = Depends(get_current_user_id),
):
    """Create a new road record."""
    return await create_road(db, data)


@router.get("", response_model=list[RoadOut])
async def get_roads(
    region: str | None = Query(None),
    road_type: str | None = Query(None),
    failure_risk: str | None = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, le=200),
    db: AsyncSession = Depends(get_db),
):
    """List roads with optional filters. Sorted by failure risk score (highest first)."""
    return await list_roads(db, region=region, road_type=road_type,
                            failure_risk=failure_risk, skip=skip, limit=limit)


@router.get("/{road_id}", response_model=RoadDetail)
async def get_road_detail(road_id: int, db: AsyncSession = Depends(get_db)):
    """Full detail for a single road including contractor info."""
    return await get_road(db, road_id)


@router.post("/scan/upload", response_model=RoadScanOut, status_code=201)
async def upload_road_scan(
    road_id: int | None = Form(None),
    latitude: float | None = Form(None),
    longitude: float | None = Form(None),
    image: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    user_id: int = Depends(get_current_user_id),
):
    """
    Module 1 — Smart Road Scan.
    Upload a road surface image; AI analyses condition and detected issues.
    """
    # Validate image type
    if image.content_type not in ("image/jpeg", "image/png", "image/webp"):
        raise HTTPException(status_code=400, detail="Only JPEG/PNG/WEBP images accepted")

    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    content = await image.read()
    if len(content) > max_bytes:
        raise HTTPException(status_code=413, detail=f"Image exceeds {settings.MAX_UPLOAD_SIZE_MB}MB limit")

    # Save to disk
    upload_dir = Path(settings.UPLOAD_DIR) / "scans"
    upload_dir.mkdir(parents=True, exist_ok=True)
    ext = Path(image.filename).suffix or ".jpg"
    filename = f"{uuid.uuid4()}{ext}"
    image_path = upload_dir / filename
    with open(image_path, "wb") as f:
        f.write(content)

    scan_data = RoadScanCreate(road_id=road_id, latitude=latitude, longitude=longitude)
    return await process_road_scan(db, scan_data, str(image_path), user_id=user_id)
