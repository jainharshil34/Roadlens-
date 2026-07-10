"""
RoadLens AI — Database Models
All five modules' tables defined here.
"""

from datetime import datetime
from enum import Enum as PyEnum

from sqlalchemy import (
    BigInteger, Boolean, Column, DateTime, Enum, Float,
    ForeignKey, Integer, String, Text, func, JSON
)
from sqlalchemy.orm import relationship

from app.db.session import Base


# ─────────────────────────────────────────
# Enums
# ─────────────────────────────────────────

class UserRole(str, PyEnum):
    ADMIN = "ADMIN"
    ENGINEER = "ENGINEER"
    CITIZEN = "CITIZEN"


class RoadType(str, PyEnum):
    NH = "NH"       # National Highway
    SH = "SH"       # State Highway
    MDR = "MDR"     # Major District Road
    ODR = "ODR"     # Other District Road
    VR = "VR"       # Village Road
    URBAN = "URBAN" # Urban/Municipal Road


class ConditionSeverity(str, PyEnum):
    GOOD = "GOOD"
    FAIR = "FAIR"
    POOR = "POOR"
    CRITICAL = "CRITICAL"


class FailureRisk(str, PyEnum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    VERY_HIGH = "VERY_HIGH"


class ComplaintStatus(str, PyEnum):
    PENDING = "PENDING"
    ROUTED = "ROUTED"
    ACKNOWLEDGED = "ACKNOWLEDGED"
    IN_PROGRESS = "IN_PROGRESS"
    RESOLVED = "RESOLVED"
    CLOSED = "CLOSED"


class ComplaintCategory(str, PyEnum):
    POTHOLE = "POTHOLE"
    SURFACE_FAILURE = "SURFACE_FAILURE"
    WATERLOGGING = "WATERLOGGING"
    MISSING_SIGNAGE = "MISSING_SIGNAGE"
    DAMAGED_DIVIDER = "DAMAGED_DIVIDER"
    SHOULDER_DAMAGE = "SHOULDER_DAMAGE"
    DRAINAGE_ISSUE = "DRAINAGE_ISSUE"
    OTHER = "OTHER"


class RepairType(str, PyEnum):
    FULL_RELAYING = "FULL_RELAYING"
    PATCH_WORK = "PATCH_WORK"
    POTHOLE_FILLING = "POTHOLE_FILLING"
    RESURFACING = "RESURFACING"
    EMERGENCY_REPAIR = "EMERGENCY_REPAIR"

# MODULE 0 — Users
# ─────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255))
    phone = Column(String(20))
    role = Column(Enum(UserRole), default=UserRole.CITIZEN)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    complaints = relationship("Complaint", back_populates="user")


# ─────────────────────────────────────────
# MODULE 3 — Contractors
# ─────────────────────────────────────────

class Contractor(Base):
    __tablename__ = "contractors"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    registration_number = Column(String(100), unique=True)
    contact_email = Column(String(255))
    contact_phone = Column(String(20))
    address = Column(Text)
    state = Column(String(100))
    district = Column(String(100))

    # Computed risk scoring (updated by background job)
    reliability_score = Column(Float, default=50.0)       # 0–100
    total_projects = Column(Integer, default=0)
    failed_projects = Column(Integer, default=0)
    avg_deterioration_rate = Column(Float, default=0.0)   # months before failure
    total_complaints = Column(Integer, default=0)
    unresolved_complaints = Column(Integer, default=0)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    roads = relationship("Road", back_populates="contractor")
    budgets = relationship("Budget", back_populates="contractor")


# ─────────────────────────────────────────
# MODULE 1 — Roads
# ─────────────────────────────────────────

class Road(Base):
    __tablename__ = "roads"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    road_code = Column(String(100), unique=True, index=True)
    road_type = Column(Enum(RoadType), nullable=False)

    # Location
    region = Column(String(100), index=True)
    district = Column(String(100))
    state = Column(String(100))
    country = Column(String(100), default="India")
    latitude_start = Column(Float)
    longitude_start = Column(Float)
    latitude_end = Column(Float)
    longitude_end = Column(Float)
    length_km = Column(Float)

    # Current condition
    current_condition = Column(Enum(ConditionSeverity), default=ConditionSeverity.FAIR)
    last_relaid_date = Column(DateTime(timezone=True))
    expected_lifespan_years = Column(Float, default=5.0)

    # Failure intelligence (computed)
    failure_risk = Column(Enum(FailureRisk), default=FailureRisk.LOW)
    failure_risk_score = Column(Float, default=0.0)       # 0–100
    repair_count_18m = Column(Integer, default=0)         # repairs in last 18 months
    complaint_count_6m = Column(Integer, default=0)       # complaints in last 6 months
    deterioration_rate = Column(Float, default=1.0)       # multiplier vs district avg
    recurring_failure = Column(Boolean, default=False)

    # Responsible authority
    authority_name = Column(String(255))
    authority_designation = Column(String(255))
    authority_email = Column(String(255))
    authority_phone = Column(String(20))
    authority_department = Column(String(255))

    contractor_id = Column(Integer, ForeignKey("contractors.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    contractor = relationship("Contractor", back_populates="roads")
    budgets = relationship("Budget", back_populates="road")
    repairs = relationship("Repair", back_populates="road", order_by="Repair.repair_date")
    complaints = relationship("Complaint", back_populates="road")
    failure_events = relationship("FailureEvent", back_populates="road", order_by="FailureEvent.event_date")
    scans = relationship("RoadScan", back_populates="road")


# ─────────────────────────────────────────
# MODULE 2 — Accountability Intelligence
# ─────────────────────────────────────────

class FailureEvent(Base):
    """Timeline entry: every significant event on a road."""
    __tablename__ = "failure_events"

    id = Column(Integer, primary_key=True, index=True)
    road_id = Column(Integer, ForeignKey("roads.id"), nullable=False)
    event_date = Column(DateTime(timezone=True), nullable=False)
    event_type = Column(String(50))  # REPAIR, COMPLAINT_SPIKE, SCAN, DETERIORATION
    description = Column(Text)
    cost_inr = Column(BigInteger, default=0)
    severity = Column(Enum(ConditionSeverity), nullable=True)
    source = Column(String(100))     # citizen_report, pwi_scan, contractor_report
    metadata_ = Column("metadata", JSON, default={})

    road = relationship("Road", back_populates="failure_events")
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class RoadScan(Base):
    """Smart Road Scan results — image upload or map selection."""
    __tablename__ = "road_scans"

    id = Column(Integer, primary_key=True, index=True)
    road_id = Column(Integer, ForeignKey("roads.id"), nullable=True)
    scanned_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    image_path = Column(String(500))
    latitude = Column(Float)
    longitude = Column(Float)

    # AI analysis output
    detected_condition = Column(Enum(ConditionSeverity))
    detected_issues = Column(JSON, default=[])   # ["pothole", "crack", "waterlogging"]
    confidence_score = Column(Float)
    ai_analysis_raw = Column(Text)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    road = relationship("Road", back_populates="scans")


# ─────────────────────────────────────────
# MODULE 4 — Budget Transparency
# ─────────────────────────────────────────

class Budget(Base):
    __tablename__ = "budgets"

    id = Column(Integer, primary_key=True, index=True)
    road_id = Column(Integer, ForeignKey("roads.id"), nullable=False)
    contractor_id = Column(Integer, ForeignKey("contractors.id"), nullable=True)

    financial_year = Column(String(10))   # e.g. "2024-25"
    sanctioned_amount = Column(BigInteger, nullable=False)   # INR paise
    released_amount = Column(BigInteger, default=0)
    spent_amount = Column(BigInteger, default=0)
    utilisation_pct = Column(Float, default=0.0)

    purpose = Column(String(255))         # "Full relaying", "Pothole repair" etc.
    fund_source = Column(String(255))     # "PWD State Fund", "PMGSY", "Smart City"
    tender_number = Column(String(100))
    work_order_date = Column(DateTime(timezone=True))
    completion_date = Column(DateTime(timezone=True))
    is_completed = Column(Boolean, default=False)

    notes = Column(Text)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    road = relationship("Road", back_populates="budgets")
    contractor = relationship("Contractor", back_populates="budgets")


# ─────────────────────────────────────────
# Repairs
# ─────────────────────────────────────────

class Repair(Base):
    __tablename__ = "repairs"

    id = Column(Integer, primary_key=True, index=True)
    road_id = Column(Integer, ForeignKey("roads.id"), nullable=False)
    budget_id = Column(Integer, ForeignKey("budgets.id"), nullable=True)
    contractor_id = Column(Integer, ForeignKey("contractors.id"), nullable=True)

    repair_type = Column(Enum(RepairType), nullable=False)
    repair_date = Column(DateTime(timezone=True), nullable=False)
    completion_date = Column(DateTime(timezone=True))
    cost_inr = Column(BigInteger, default=0)

    condition_before = Column(Enum(ConditionSeverity))
    condition_after = Column(Enum(ConditionSeverity))
    description = Column(Text)
    is_emergency = Column(Boolean, default=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    road = relationship("Road", back_populates="repairs")


# ─────────────────────────────────────────
# MODULE 4 — Complaints
# ─────────────────────────────────────────

class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(Integer, primary_key=True, index=True)
    reference_number = Column(String(50), unique=True, index=True)  # RL-2025-04782

    road_id = Column(Integer, ForeignKey("roads.id"), nullable=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)

    # Raw input
    raw_description = Column(Text, nullable=False)
    latitude = Column(Float)
    longitude = Column(Float)
    image_path = Column(String(500))

    # AI-processed output
    category = Column(Enum(ComplaintCategory))
    severity = Column(Enum(ConditionSeverity))
    ai_summary = Column(Text)             # structured formal complaint text
    ai_routing_reason = Column(Text)

    # Routing
    routed_to_name = Column(String(255))
    routed_to_designation = Column(String(255))
    routed_to_email = Column(String(255))
    routed_to_department = Column(String(255))

    status = Column(Enum(ComplaintStatus), default=ComplaintStatus.PENDING)
    resolution_notes = Column(Text)
    resolved_at = Column(DateTime(timezone=True))

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    road = relationship("Road", back_populates="complaints")
    user = relationship("User", back_populates="complaints")
