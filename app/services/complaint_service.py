"""
RoadLens AI — Complaint Service
Module 4: AI-powered complaint routing.
"""

import random
import string
from datetime import datetime, timezone

from sqlalchemy import select, and_, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from fastapi import HTTPException

from app.models.models import (
    Complaint, Road, Repair, ComplaintStatus, ComplaintCategory, ConditionSeverity
)
from app.schemas.schemas import ComplaintCreate, ComplaintStatusUpdate
from app.services.ai_service import process_complaint


def _generate_reference() -> str:
    year = datetime.now().year
    suffix = "".join(random.choices(string.digits, k=5))
    return f"RL-{year}-{suffix}"


async def _build_repair_summary(db: AsyncSession, road_id: int) -> str:
    result = await db.execute(
        select(Repair)
        .where(Repair.road_id == road_id)
        .order_by(Repair.repair_date.desc())
        .limit(3)
    )
    repairs = result.scalars().all()
    if not repairs:
        return "No repair history available"
    parts = [
        f"{r.repair_type.value} on {r.repair_date.strftime('%b %Y')} "
        f"(₹{r.cost_inr:,})"
        for r in repairs
    ]
    return "; ".join(parts)


async def submit_complaint(
    db: AsyncSession,
    data: ComplaintCreate,
    user_id: int | None = None,
) -> Complaint:
    # Resolve road if provided
    road = None
    road_name = ""
    road_type = "MDR"
    contractor_name = ""
    region = "Ludhiana, Punjab"

    if data.road_id:
        road_result = await db.execute(
            select(Road)
            .options(selectinload(Road.contractor))
            .where(Road.id == data.road_id)
        )
        road = road_result.scalar_one_or_none()
        if road:
            road_name = road.name
            road_type = road.road_type.value
            region = f"{road.region}, {road.state or 'Punjab'}"
            if road.contractor:
                contractor_name = road.contractor.name

    repair_summary = ""
    country_code = "IN"
    if road:
        repair_summary = await _build_repair_summary(db, road.id)
        if road.country == "Kenya":
            country_code = "KE"
        elif road.country == "Brazil":
            country_code = "BR"

    # AI routing
    ai_result = await process_complaint(
        raw_description=data.raw_description,
        road_name=road_name,
        road_type=road_type,
        region=region,
        contractor_name=contractor_name,
        repair_history_summary=repair_summary,
        country_code=country_code,
    )

    complaint = Complaint(
        reference_number=_generate_reference(),
        road_id=data.road_id,
        user_id=user_id,
        raw_description=data.raw_description,
        latitude=data.latitude,
        longitude=data.longitude,
        category=ComplaintCategory(ai_result.get("category", "OTHER")),
        severity=ConditionSeverity(ai_result.get("severity", "FAIR")),
        ai_summary=ai_result.get("ai_summary", ""),
        ai_routing_reason=ai_result.get("ai_routing_reason", ""),
        routed_to_name=ai_result.get("routed_to_name", ""),
        routed_to_designation=ai_result.get("routed_to_designation", ""),
        routed_to_email=ai_result.get("routed_to_email", ""),
        routed_to_department=ai_result.get("routed_to_department", ""),
        status=ComplaintStatus.ROUTED,
    )
    db.add(complaint)
    await db.flush()
    await db.refresh(complaint)
    return complaint


async def get_complaint(db: AsyncSession, reference: str) -> Complaint:
    result = await db.execute(
        select(Complaint).where(Complaint.reference_number == reference)
    )
    c = result.scalar_one_or_none()
    if not c:
        raise HTTPException(status_code=404, detail="Complaint not found")
    return c


async def update_complaint_status(
    db: AsyncSession,
    reference: str,
    update: ComplaintStatusUpdate,
) -> Complaint:
    c = await get_complaint(db, reference)
    c.status = update.status
    if update.resolution_notes:
        c.resolution_notes = update.resolution_notes
    if update.status == ComplaintStatus.RESOLVED:
        c.resolved_at = datetime.now(timezone.utc)
    await db.flush()
    await db.refresh(c)
    return c


async def list_complaints(
    db: AsyncSession,
    road_id: int | None = None,
    status: str | None = None,
    user_id: int | None = None,
    skip: int = 0,
    limit: int = 50,
) -> list[Complaint]:
    q = select(Complaint).options(selectinload(Complaint.road))
    if road_id:
        q = q.where(Complaint.road_id == road_id)
    if status:
        q = q.where(Complaint.status == status)
    if user_id is not None:
        q = q.where(Complaint.user_id == user_id)
    q = q.order_by(Complaint.created_at.desc()).offset(skip).limit(limit)
    result = await db.execute(q)
    return list(result.scalars().all())


async def list_user_complaints(
    db: AsyncSession,
    user_id: int,
    skip: int = 0,
    limit: int = 50,
) -> list[Complaint]:
    return await list_complaints(db, user_id=user_id, skip=skip, limit=limit)


async def get_complaint_stats(db: AsyncSession) -> dict:
    total = await db.execute(select(func.count(Complaint.id)))
    pending = await db.execute(
        select(func.count(Complaint.id)).where(
            Complaint.status.in_([ComplaintStatus.PENDING, ComplaintStatus.ROUTED])
        )
    )
    resolved = await db.execute(
        select(func.count(Complaint.id)).where(
            Complaint.status == ComplaintStatus.RESOLVED
        )
    )
    return {
        "total": total.scalar() or 0,
        "pending": pending.scalar() or 0,
        "resolved": resolved.scalar() or 0,
    }
