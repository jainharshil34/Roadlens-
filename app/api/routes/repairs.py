"""
RoadLens AI — Repairs & Failure Events Routes
Supporting routes for repair history and timeline event logging.
"""

from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel
from typing import Optional

from app.db.session import get_db
from app.core.security import get_current_user_id
from app.models.models import Repair, FailureEvent, RepairType, ConditionSeverity

router = APIRouter(tags=["Repairs & Events"])


# ─────────────────────────────────────────
# Repair schemas (inline — small enough)
# ─────────────────────────────────────────

class RepairCreate(BaseModel):
    road_id: int
    budget_id: Optional[int] = None
    contractor_id: Optional[int] = None
    repair_type: RepairType
    repair_date: datetime
    completion_date: Optional[datetime] = None
    cost_inr: int = 0
    condition_before: Optional[ConditionSeverity] = None
    condition_after: Optional[ConditionSeverity] = None
    description: Optional[str] = None
    is_emergency: bool = False


class RepairOut(BaseModel):
    id: int
    road_id: int
    repair_type: RepairType
    repair_date: datetime
    completion_date: Optional[datetime]
    cost_inr: int
    condition_before: Optional[ConditionSeverity]
    condition_after: Optional[ConditionSeverity]
    description: Optional[str]
    is_emergency: bool
    model_config = {"from_attributes": True}


class FailureEventCreate(BaseModel):
    road_id: int
    event_date: datetime
    event_type: str   # REPAIR, COMPLAINT_SPIKE, SCAN, DETERIORATION
    description: Optional[str] = None
    cost_inr: int = 0
    severity: Optional[ConditionSeverity] = None
    source: Optional[str] = None


# ─────────────────────────────────────────
# Repair routes
# ─────────────────────────────────────────

@router.post("/repairs", response_model=RepairOut, status_code=201,
             tags=["Repairs & Events"])
async def log_repair(
    data: RepairCreate,
    db: AsyncSession = Depends(get_db),
    _: int = Depends(get_current_user_id),
):
    """
    Log a repair event on a road.
    Automatically creates a corresponding FailureEvent timeline entry.
    """
    repair = Repair(**data.model_dump())
    db.add(repair)
    await db.flush()

    # Auto-create timeline event
    event = FailureEvent(
        road_id=data.road_id,
        event_date=data.repair_date,
        event_type="REPAIR",
        description=f"{data.repair_type.value.replace('_', ' ').title()} — {data.description or ''}",
        cost_inr=data.cost_inr,
        condition_after=data.condition_after,
        source="contractor_report",
    )
    db.add(event)
    await db.flush()
    await db.refresh(repair)
    return repair


@router.get("/roads/{road_id}/repairs", response_model=list[RepairOut],
            tags=["Repairs & Events"])
async def get_road_repairs(road_id: int, db: AsyncSession = Depends(get_db)):
    """All repair records for a road, ordered chronologically."""
    result = await db.execute(
        select(Repair)
        .where(Repair.road_id == road_id)
        .order_by(Repair.repair_date.asc())
    )
    return result.scalars().all()


# ─────────────────────────────────────────
# Failure Event routes (manual timeline entries)
# ─────────────────────────────────────────

@router.post("/events", status_code=201, tags=["Repairs & Events"])
async def log_failure_event(
    data: FailureEventCreate,
    db: AsyncSession = Depends(get_db),
    _: int = Depends(get_current_user_id),
):
    """Manually log a failure event (e.g. COMPLAINT_SPIKE, DETERIORATION scan result)."""
    event = FailureEvent(**data.model_dump())
    db.add(event)
    await db.flush()
    await db.refresh(event)
    return {"id": event.id, "message": "Event logged successfully"}


@router.delete("/repairs/{repair_id}", status_code=204, tags=["Repairs & Events"])
async def delete_repair(
    repair_id: int,
    db: AsyncSession = Depends(get_db),
    _: int = Depends(get_current_user_id),
):
    """Delete a repair record (admin correction)."""
    result = await db.execute(select(Repair).where(Repair.id == repair_id))
    repair = result.scalar_one_or_none()
    if not repair:
        raise HTTPException(status_code=404, detail="Repair not found")
    await db.delete(repair)
