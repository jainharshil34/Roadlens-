"""
RoadLens AI — Contractor Routes
Module 3: Contractor Risk Scoring
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.core.security import get_current_user_id
from app.schemas.schemas import ContractorCreate, ContractorOut, ContractorRiskDetail, ContractorLeaderboard
from app.services.contractor_service import (
    create_contractor,
    get_contractor,
    list_contractors,
    recompute_contractor_score,
    get_contractor_leaderboard,
    get_contractor_risk_detail,
)

router = APIRouter(prefix="/contractors", tags=["Contractors — Module 3"])


@router.post("", response_model=ContractorOut, status_code=201)
async def add_contractor(
    data: ContractorCreate,
    db: AsyncSession = Depends(get_db),
    _: int = Depends(get_current_user_id),
):
    """Register a new contractor."""
    return await create_contractor(db, data)


@router.get("", response_model=list[ContractorOut])
async def get_contractors(
    district: str | None = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, le=200),
    db: AsyncSession = Depends(get_db),
):
    """
    List all contractors sorted by reliability score (lowest/riskiest first).
    Used to populate the dashboard contractor risk panel.
    """
    return await list_contractors(db, district=district, skip=skip, limit=limit)


@router.get("/leaderboard", response_model=list[ContractorLeaderboard])
async def contractor_leaderboard(
    limit: int = Query(10, le=50),
    db: AsyncSession = Depends(get_db),
):
    """
    Contractor risk leaderboard — most risky at top.
    The demo's 'high-risk contractor' panel.
    """
    return await get_contractor_leaderboard(db, limit=limit)


@router.get("/{contractor_id}", response_model=ContractorRiskDetail)
async def get_contractor_detail(
    contractor_id: int,
    db: AsyncSession = Depends(get_db),
):
    """Full contractor risk detail — score breakdown, high-risk roads."""
    return await get_contractor_risk_detail(db, contractor_id)


@router.post("/{contractor_id}/recompute-score", response_model=ContractorOut)
async def recompute_score(
    contractor_id: int,
    db: AsyncSession = Depends(get_db),
    _: int = Depends(get_current_user_id),
):
    """
    Manually trigger a reliability score recomputation for a contractor.
    In production this runs as a nightly Celery task.
    """
    return await recompute_contractor_score(db, contractor_id)


@router.post("/recompute-all")
async def recompute_all_scores(
    db: AsyncSession = Depends(get_db),
    _: int = Depends(get_current_user_id),
):
    """Recompute reliability scores for all contractors. Admin-only in production."""
    from sqlalchemy import select
    from app.models.models import Contractor

    result = await db.execute(select(Contractor.id))
    ids = [row[0] for row in result.all()]

    updated = 0
    for cid in ids:
        await recompute_contractor_score(db, cid)
        updated += 1

    return {"message": f"Recomputed scores for {updated} contractors"}


@router.get("/{contractor_id}/cluster-analysis")
async def cross_road_cluster(
    contractor_id: int,
    db: AsyncSession = Depends(get_db),
):
    """
    Novel: detects if a contractor's roads ALL fail in the same months.
    Systemic material quality failure / procurement fraud indicator.
    This is intelligence no other platform provides.
    """
    from app.services.contractor_service import detect_cross_road_cluster
    return await detect_cross_road_cluster(db, contractor_id)
