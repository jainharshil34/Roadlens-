"""
RoadLens AI — Dashboard Routes
Module 5: Civic Transparency Dashboard
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.schemas.schemas import DashboardStats, HeatmapPoint
from app.services.dashboard_service import (
    get_dashboard_stats,
    get_heatmap_data,
    get_region_summary,
)

router = APIRouter(prefix="/dashboard", tags=["Dashboard — Module 5"])


@router.get("/stats", response_model=DashboardStats)
async def dashboard_stats(db: AsyncSession = Depends(get_db)):
    """
    Top-level dashboard numbers:
    total roads, high-risk count, complaint totals, contractor scores, budget totals.
    """
    return await get_dashboard_stats(db)


@router.get("/heatmap", response_model=list[HeatmapPoint])
async def failure_heatmap(
    region: str | None = Query(None, description="Filter by region/district"),
    min_risk_score: float = Query(0.0, ge=0, le=100),
    db: AsyncSession = Depends(get_db),
):
    """
    Geo data for the failure risk heatmap overlay on the map.
    Returns lat/lng + risk score for each road with valid coordinates.
    """
    return await get_heatmap_data(db, region=region, min_risk_score=min_risk_score)


@router.get("/region/{region}")
async def region_summary(
    region: str,
    db: AsyncSession = Depends(get_db),
):
    """
    Aggregate stats for a region/district.
    Useful for scoping the demo to one area (e.g. Ludhiana ward 8).
    """
    return await get_region_summary(db, region)
