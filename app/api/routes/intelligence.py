"""
RoadLens AI — Failure Intelligence Routes
Module 2: Accountability Intelligence Engine
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.core.security import get_current_user_id
from app.schemas.schemas import FailureInsight, FailureEventOut
from app.services.road_service import compute_failure_intelligence, get_failure_timeline, compute_road_prediction, get_road
from app.services.ai_service import answer_road_query
from pydantic import BaseModel

router = APIRouter(prefix="/intelligence", tags=["Failure Intelligence — Module 2"])


class QueryRequest(BaseModel):
    question: str


@router.get("/roads/{road_id}/insight", response_model=FailureInsight)
async def get_road_insight(
    road_id: int,
    db: AsyncSession = Depends(get_db),
):
    """
    Core feature — runs the Accountability Intelligence Engine on a road.
    Returns AI-generated failure insight, risk score, timeline, and recommendations.
    This is the 'wow moment' in the demo.
    """
    return await compute_failure_intelligence(db, road_id)


@router.get("/roads/{road_id}/timeline", response_model=list[FailureEventOut])
async def get_timeline(
    road_id: int,
    db: AsyncSession = Depends(get_db),
):
    """
    Returns the full failure timeline for a road.
    Every repair, complaint spike, scan, and deterioration event — chronologically.
    """
    return await get_failure_timeline(db, road_id)


@router.post("/roads/{road_id}/query")
async def query_road(
    road_id: int,
    body: QueryRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Conversational querying — 'Why is this road high-risk?'
    AI answers using the road's actual data as context.
    """
    road = await get_road(db, road_id)
    context = {
        "road_name": road.name,
        "road_type": road.road_type.value,
        "region": road.region,
        "condition": road.current_condition.value,
        "failure_risk": road.failure_risk.value,
        "failure_risk_score": road.failure_risk_score,
        "repair_count_18m": road.repair_count_18m,
        "complaint_count_6m": road.complaint_count_6m,
        "recurring_failure": road.recurring_failure,
        "last_relaid_date": str(road.last_relaid_date),
        "contractor": road.contractor.name if road.contractor else "Unknown",
        "contractor_reliability": road.contractor.reliability_score if road.contractor else "N/A",
        "authority": road.authority_name,
        "authority_department": road.authority_department,
    }
    answer = await answer_road_query(body.question, context)
    return {"question": body.question, "answer": answer, "road_id": road_id}


@router.get("/high-risk", response_model=list[FailureInsight])
async def get_high_risk_roads(
    region: str | None = Query(None),
    limit: int = Query(10, le=50),
    db: AsyncSession = Depends(get_db),
):
    """
    Returns the top N highest-risk roads.
    Used to populate the dashboard failure hotspot panel.
    """
    from sqlalchemy import select
    from app.models.models import Road, FailureRisk

    q = select(Road).where(
        Road.failure_risk.in_([FailureRisk.HIGH, FailureRisk.VERY_HIGH])
    )
    if region:
        q = q.where(Road.region.ilike(f"%{region}%"))
    q = q.order_by(Road.failure_risk_score.desc()).limit(limit)

    result = await db.execute(q)
    roads = result.scalars().all()

    # Return lightweight summaries without re-running AI for each
    insights = []
    for road in roads:
        timeline = await get_failure_timeline(db, road.id)
        insights.append({
            "road_id": road.id,
            "road_name": road.name,
            "failure_risk": road.failure_risk,
            "failure_risk_score": road.failure_risk_score,
            "recurring_failure": road.recurring_failure,
            "repair_count_18m": road.repair_count_18m,
            "complaint_count_6m": road.complaint_count_6m,
            "total_spent_inr": 0,
            "deterioration_rate": road.deterioration_rate,
            "ai_insight": f"This road has failure risk score {road.failure_risk_score}/100.",
            "ai_recommendation": "Run full insight analysis for detailed recommendation.",
            "timeline": timeline,
        })
    return insights


@router.get("/roads/{road_id}/prediction")
async def get_road_prediction(
    road_id: int,
    db: AsyncSession = Depends(get_db),
):
    """
    Computes a monsoon failure prediction dynamically using actual failure correlation patterns.
    """
    return await compute_road_prediction(db, road_id)


@router.get("/predictions")
async def get_all_predictions(
    db: AsyncSession = Depends(get_db),
):
    """
    Get predictions for all roads. Highly optimized to avoid multiple roundtrips in the frontend.
    """
    from sqlalchemy import select
    from app.models.models import Road
    
    result = await db.execute(select(Road.id))
    road_ids = result.scalars().all()
    
    preds = []
    for r_id in road_ids:
        try:
            pred = await compute_road_prediction(db, r_id)
            preds.append(pred)
        except Exception as e:
            # Skip failed predictions silently to ensure resilience
            pass
    return preds
