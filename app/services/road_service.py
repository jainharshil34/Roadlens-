"""
RoadLens AI — Road Service v2
==============================
Fixed:
  - Timezone-naive datetime bug on last_relaid_date comparison
  - All DB queries run in parallel (asyncio.gather) — was sequential
  - Failure intelligence now uses deterministic scoring engine first

Novel:
  - Full FailureDNA computed from real repair/complaint date data
  - Monsoon correlation, collusion, interval decay, BEI all integrated
  - Score is now reproducible — same inputs = same score always
  - AI only writes the narrative, not the number
"""

import asyncio
from datetime import datetime, timezone, timedelta
from typing import Any

from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from fastapi import HTTPException

from app.models.models import (
    Road, Repair, Complaint, Budget, FailureEvent,
    ConditionSeverity, FailureRisk, RoadScan, RepairType
)
from app.schemas.schemas import RoadCreate, RoadScanCreate
from app.services.ai_service import analyse_failure_pattern, analyse_road_image
from app.services.scoring_engine import (
    RepairInterval, compute_failure_dna, FailureDNA
)


# ─────────────────────────────────────────
# Road CRUD
# ─────────────────────────────────────────

async def create_road(db: AsyncSession, data: RoadCreate) -> Road:
    road = Road(**data.model_dump())
    db.add(road)
    await db.flush()
    await db.refresh(road)
    return road


async def get_road(db: AsyncSession, road_id: int) -> Road:
    result = await db.execute(
        select(Road)
        .options(selectinload(Road.contractor))
        .where(Road.id == road_id)
    )
    road = result.scalar_one_or_none()
    if not road:
        raise HTTPException(status_code=404, detail="Road not found")
    return road


async def list_roads(
    db: AsyncSession,
    region: str | None = None,
    road_type: str | None = None,
    failure_risk: str | None = None,
    skip: int = 0,
    limit: int = 50,
) -> list[Road]:
    q = select(Road).options(selectinload(Road.contractor))
    if region:
        q = q.where(Road.region.ilike(f"%{region}%"))
    if road_type:
        q = q.where(Road.road_type == road_type)
    if failure_risk:
        q = q.where(Road.failure_risk == failure_risk)
    q = q.offset(skip).limit(limit).order_by(Road.failure_risk_score.desc())
    result = await db.execute(q)
    return list(result.scalars().all())


# ─────────────────────────────────────────
# Module 2 — Failure Intelligence Engine v2
# ─────────────────────────────────────────

def _ensure_utc(dt: datetime) -> datetime:
    """Fix timezone-naive datetimes stored in DB."""
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


async def compute_failure_intelligence(db: AsyncSession, road_id: int) -> dict[str, Any]:
    """
    v2 — runs all DB queries in parallel, computes FailureDNA
    deterministically, then asks AI to narrate the findings.
    """
    road = await get_road(db, road_id)
    now = datetime.now(timezone.utc)
    cutoff_18m = now - timedelta(days=548)
    cutoff_6m = now - timedelta(days=180)

    # ── Run all DB queries in parallel ────────────────────
    (
        repairs_result,
        complaints_result,
        budget_result,
        timeline_result,
        all_complaints_result,
    ) = await asyncio.gather(
        db.execute(
            select(Repair)
            .where(Repair.road_id == road_id)
            .order_by(Repair.repair_date.asc())
        ),
        db.execute(
            select(Complaint.created_at)
            .where(
                and_(Complaint.road_id == road_id, Complaint.created_at >= cutoff_6m)
            )
        ),
        db.execute(
            select(func.sum(Budget.sanctioned_amount), func.sum(Budget.spent_amount))
            .where(Budget.road_id == road_id)
        ),
        db.execute(
            select(FailureEvent)
            .where(FailureEvent.road_id == road_id)
            .order_by(FailureEvent.event_date.asc())
        ),
        db.execute(
            select(Complaint.created_at)
            .where(Complaint.road_id == road_id)
        ),
    )

    all_repairs = repairs_result.scalars().all()
    complaint_dates_6m = [_ensure_utc(row[0]) for row in complaints_result.all() if row[0]]
    budget_row = budget_result.one()
    total_sanctioned = int(budget_row[0] or 0)
    total_spent = int(budget_row[1] or 0)
    full_timeline = timeline_result.scalars().all()
    all_complaint_dates = [_ensure_utc(row[0]) for row in all_complaints_result.all() if row[0]]

    # ── Prepare data for scoring engine ───────────────────
    recent_repairs = [r for r in all_repairs if _ensure_utc(r.repair_date) >= cutoff_18m]
    repair_intervals = [
        RepairInterval(
            repair_date=_ensure_utc(r.repair_date),
            repair_type=r.repair_type.value,
            cost_inr=r.cost_inr,
        )
        for r in recent_repairs
    ]

    repair_dicts = [
        {
            "contractor_id": r.contractor_id,
            "repair_type": r.repair_type.value,
            "repair_date": _ensure_utc(r.repair_date),
            "cost_inr": r.cost_inr,
        }
        for r in all_repairs
    ]

    repair_dates_all = [_ensure_utc(r.repair_date) for r in all_repairs]

    # Last relaid months ago (timezone-safe)
    last_relaid_months = 0
    if road.last_relaid_date:
        delta = now - _ensure_utc(road.last_relaid_date)
        last_relaid_months = max(0, int(delta.days / 30))

    contractor_reliability = road.contractor.reliability_score if road.contractor else 50.0
    original_contractor_id = road.contractor_id

    # ── Deterministic scoring ──────────────────────────────
    dna: FailureDNA = compute_failure_dna(
        road_id=road.id,
        road_name=road.name,
        repair_intervals=repair_intervals,
        repair_dicts=repair_dicts,
        complaint_dates=all_complaint_dates,
        repair_dates=repair_dates_all,
        total_spent_inr=total_spent,
        sanctioned_inr=total_sanctioned,
        last_relaid_months_ago=last_relaid_months,
        expected_lifespan_years=road.expected_lifespan_years or 5.0,
        road_length_km=road.length_km or 1.0,
        contractor_reliability=contractor_reliability,
        original_contractor_id=original_contractor_id,
    )

    # ── Timeline summary for AI ────────────────────────────
    recent_events = sorted(full_timeline, key=lambda e: e.event_date)[-6:]
    timeline_summary = "; ".join(
        f"{_ensure_utc(e.event_date).strftime('%b %Y')}: {e.event_type} — {(e.description or '')[:60]}"
        for e in recent_events
    ) or "No timeline events"

    # ── AI narrates the deterministic score ───────────────
    country_code = "IN"
    if road.country == "Kenya":
        country_code = "KE"
    elif road.country == "Brazil":
        country_code = "BR"

    ai_result = await analyse_failure_pattern(
        road_name=road.name,
        road_type=road.road_type.value,
        deterministic_score=dna.deterministic_score,
        score_breakdown=dna.score_breakdown,
        red_flags=dna.red_flags,
        repair_count_18m=len(recent_repairs),
        complaint_count_6m=len(complaint_dates_6m),
        total_spent_inr=total_spent,
        sanctioned_inr=total_sanctioned,
        last_relaid_months_ago=last_relaid_months,
        contractor_reliability=contractor_reliability,
        deterioration_rate=road.deterioration_rate,
        monsoon_pattern=dna.monsoon_analysis.get("pattern", "UNKNOWN"),
        collusion_detected=dna.collusion_analysis.get("collusion_detected", False),
        interval_trend=dna.interval_analysis.get("interval_trend", "STABLE"),
        bei_score=dna.budget_efficiency.get("bei_score", 50),
        bei_verdict=dna.budget_efficiency.get("verdict", "UNKNOWN"),
        timeline_summary=timeline_summary,
        country_code=country_code,
    )

    # ── Update road record ─────────────────────────────────
    road.repair_count_18m = len(recent_repairs)
    road.complaint_count_6m = len(complaint_dates_6m)
    road.failure_risk_score = dna.deterministic_score
    road.failure_risk = FailureRisk(ai_result["failure_risk"])
    road.recurring_failure = ai_result["recurring_failure"]

    score = dna.deterministic_score
    if score >= 75:
        road.current_condition = ConditionSeverity.CRITICAL
    elif score >= 50:
        road.current_condition = ConditionSeverity.POOR
    elif score >= 25:
        road.current_condition = ConditionSeverity.FAIR
    else:
        road.current_condition = ConditionSeverity.GOOD

    await db.flush()

    return {
        "road_id": road.id,
        "road_name": road.name,
        "failure_risk": road.failure_risk,
        "failure_risk_score": dna.deterministic_score,
        "recurring_failure": ai_result["recurring_failure"],
        "repair_count_18m": len(recent_repairs),
        "complaint_count_6m": len(complaint_dates_6m),
        "total_spent_inr": total_spent,
        "deterioration_rate": road.deterioration_rate,
        "data_confidence": dna.data_confidence,

        # AI narrative
        "ai_insight": ai_result["ai_insight"],
        "ai_recommendation": ai_result["ai_recommendation"],
        "accountability_gap": ai_result.get("accountability_gap", ""),

        # Novel: full score breakdown (explainable AI)
        "score_breakdown": dna.score_breakdown,
        "red_flags": dna.red_flags,

        # Novel: sub-analyses
        "repair_interval_analysis": dna.interval_analysis,
        "monsoon_analysis": dna.monsoon_analysis,
        "collusion_analysis": dna.collusion_analysis,
        "budget_efficiency": dna.budget_efficiency,
        "complaint_velocity": dna.complaint_velocity,

        "timeline": full_timeline,
    }


async def get_failure_timeline(db: AsyncSession, road_id: int) -> list[FailureEvent]:
    result = await db.execute(
        select(FailureEvent)
        .where(FailureEvent.road_id == road_id)
        .order_by(FailureEvent.event_date.asc())
    )
    return list(result.scalars().all())


# ─────────────────────────────────────────
# Road Scan
# ─────────────────────────────────────────

async def process_road_scan(
    db: AsyncSession,
    scan_data: RoadScanCreate,
    image_path: str,
    user_id: int | None = None,
) -> RoadScan:
    ai_result = await analyse_road_image(image_path)

    scan = RoadScan(
        road_id=scan_data.road_id,
        scanned_by=user_id,
        image_path=image_path,
        latitude=scan_data.latitude,
        longitude=scan_data.longitude,
        detected_condition=ai_result.get("detected_condition"),
        detected_issues=ai_result.get("detected_issues", []),
        confidence_score=ai_result.get("confidence_score"),
        ai_analysis_raw=ai_result.get("ai_analysis_raw", ""),
    )
    db.add(scan)
    await db.flush()
    await db.refresh(scan)
    return scan


async def compute_road_prediction(db: AsyncSession, road_id: int) -> dict[str, Any]:
    """
    Computes a monsoon failure prediction dynamically.
    Instead of hardcoding, it uses the road's deterioration rate, country configuration,
    and computed monsoon correlation to project the failure month and probability.
    """
    import calendar
    from app.core.country_config import get_country_config

    road = await get_road(db, road_id)

    # Get failure intelligence (uses deterministic DNA scoring)
    intel = await compute_failure_intelligence(db, road_id)
    monsoon_analysis = intel.get("monsoon_analysis", {})
    pattern = monsoon_analysis.get("pattern", "YEAR_ROUND")
    monsoon_correlation = monsoon_analysis.get("monsoon_correlation", 0.0)

    # Get last repairs for cost estimation
    repairs_res = await db.execute(
        select(Repair)
        .where(Repair.road_id == road_id)
        .order_by(Repair.repair_date.desc())
        .limit(3)
    )
    repairs = repairs_res.scalars().all()
    costs = [r.cost_inr for r in repairs if r.cost_inr > 0]
    estimated_repair_cost_inr = int(sum(costs) / len(costs)) if costs else 500000

    # Get country code and configuration
    country_code = "IN"
    if road.country == "Kenya":
        country_code = "KE"
    elif road.country == "Brazil":
        country_code = "BR"

    config = get_country_config(country_code)
    monsoon_months = config.monsoon_months

    # Determine the target prediction year dynamically
    now = datetime.now(timezone.utc)
    current_year = now.year
    current_month = now.month

    # Monsoon start and post-monsoon months
    monsoon_start = min(monsoon_months)
    monsoon_end = max(monsoon_months)

    # Post-monsoon month is usually monsoon_end + 1, capped at 12
    post_monsoon_month = min(12, monsoon_end + 1)

    # Determine predicted year: if the monsoon aftermath has already passed this year, predict for next year
    predicted_year = current_year
    if current_month > post_monsoon_month:
        predicted_year = current_year + 1

    # Translate month integers to human readable names
    monsoon_start_name = calendar.month_name[monsoon_start]
    post_monsoon_name = calendar.month_name[post_monsoon_month]
    mid_monsoon_name1 = calendar.month_name[max(1, monsoon_start + 1)]
    mid_monsoon_name2 = calendar.month_name[min(12, monsoon_end - 1)]

    # Compute dynamic failure probability
    deterioration_impact = (road.deterioration_rate or 1.0) * 0.1
    if pattern == "MONSOON_DRIVEN":
        probability = min(0.99, 0.70 + (monsoon_correlation * 0.15) + deterioration_impact)
        predicted_month = f"{post_monsoon_name} {predicted_year}"
        basis = f"{round(monsoon_correlation * 100)}% post-monsoon failure clustering. Strong seasonal correlation verified."
        confidence = "HIGH"
    elif pattern == "MONSOON_SENSITIVE":
        probability = min(0.99, 0.40 + (monsoon_correlation * 0.15) + deterioration_impact)
        predicted_month = f"{mid_monsoon_name1}-{mid_monsoon_name2} {predicted_year}"
        basis = f"{round(monsoon_correlation * 100)}% failures cluster during heavy rains. Bitumen grade degradation correlation is medium."
        confidence = "MEDIUM"
    else:
        probability = min(0.99, 0.15 + deterioration_impact)
        predicted_month = "No seasonal pattern detected"
        basis = "Failures distributed uniformly throughout the year."
        confidence = "LOW"

    recommended_action = (
        f"Pre-budget {config.currency_symbol}{estimated_repair_cost_inr:,} for emergency works "
        f"before the {monsoon_start_name} monsoon onset. Schedule independent structural audit in {calendar.month_name[max(1, monsoon_start - 1)]}."
    )

    return {
        "road_id": road_id,
        "road_name": road.name,
        "monsoon_pattern": pattern,
        "failure_probability": round(probability, 2),
        "predicted_failure_month": predicted_month,
        "estimated_repair_cost_inr": estimated_repair_cost_inr,
        "recommended_action": recommended_action,
        "confidence": confidence,
        "basis": basis
    }
