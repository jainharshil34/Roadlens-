"""
RoadLens AI — Pydantic Schemas
Request bodies, response models, and internal DTOs.
"""

from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, EmailStr, field_validator

from app.models.models import (
    ComplaintCategory, ComplaintStatus, ConditionSeverity,
    FailureRisk, RepairType, RoadType, UserRole
)


# ─────────────────────────────────────────
# Shared / base
# ─────────────────────────────────────────

class TimestampMixin(BaseModel):
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    model_config = {"from_attributes": True}


# ─────────────────────────────────────────
# Auth / Users
# ─────────────────────────────────────────

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    phone: Optional[str] = None

    @field_validator("password")
    @classmethod
    def password_min_length(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class UserOut(TimestampMixin):
    id: int
    email: str
    full_name: Optional[str]
    phone: Optional[str]
    role: UserRole
    is_active: bool


# ─────────────────────────────────────────
# Contractors
# ─────────────────────────────────────────

class ContractorCreate(BaseModel):
    name: str
    registration_number: Optional[str] = None
    contact_email: Optional[EmailStr] = None
    contact_phone: Optional[str] = None
    address: Optional[str] = None
    state: Optional[str] = None
    district: Optional[str] = None


class ContractorOut(TimestampMixin):
    id: int
    name: str
    registration_number: Optional[str]
    contact_email: Optional[str]
    contact_phone: Optional[str]
    state: Optional[str]
    district: Optional[str]
    reliability_score: float
    total_projects: int
    failed_projects: int
    avg_deterioration_rate: float
    total_complaints: int
    unresolved_complaints: int


class ContractorRiskDetail(ContractorOut):
    risk_breakdown: dict[str, Any] = {}
    high_risk_roads: list[dict] = []
    recent_failures: list[dict] = []


# ─────────────────────────────────────────
# Roads — Module 1
# ─────────────────────────────────────────

class RoadCreate(BaseModel):
    name: str
    road_code: str
    road_type: RoadType
    region: str
    district: Optional[str] = None
    state: Optional[str] = None
    country: str = "India"
    latitude_start: Optional[float] = None
    longitude_start: Optional[float] = None
    latitude_end: Optional[float] = None
    longitude_end: Optional[float] = None
    length_km: Optional[float] = None
    last_relaid_date: Optional[datetime] = None
    expected_lifespan_years: float = 5.0
    authority_name: Optional[str] = None
    authority_designation: Optional[str] = None
    authority_email: Optional[str] = None
    authority_phone: Optional[str] = None
    authority_department: Optional[str] = None
    contractor_id: Optional[int] = None


class RoadOut(TimestampMixin):
    id: int
    name: str
    road_code: str
    road_type: RoadType
    region: str
    district: Optional[str]
    state: Optional[str]
    current_condition: ConditionSeverity
    last_relaid_date: Optional[datetime]
    failure_risk: FailureRisk
    failure_risk_score: float
    repair_count_18m: int
    complaint_count_6m: int
    deterioration_rate: float
    recurring_failure: bool
    authority_name: Optional[str]
    authority_designation: Optional[str]
    authority_email: Optional[str]
    authority_department: Optional[str]
    contractor_id: Optional[int]


class RoadDetail(RoadOut):
    latitude_start: Optional[float]
    longitude_start: Optional[float]
    latitude_end: Optional[float]
    longitude_end: Optional[float]
    length_km: Optional[float]
    authority_phone: Optional[str]
    contractor: Optional[ContractorOut] = None


# ─────────────────────────────────────────
# Module 2 — Failure Intelligence
# ─────────────────────────────────────────

class FailureEventOut(BaseModel):
    id: int
    road_id: int
    event_date: datetime
    event_type: str
    description: Optional[str]
    cost_inr: int
    severity: Optional[ConditionSeverity]
    source: Optional[str]
    model_config = {"from_attributes": True}


class FailureInsight(BaseModel):
    """AI-generated insight about a road's failure pattern."""
    road_id: int
    road_name: str
    failure_risk: FailureRisk
    failure_risk_score: float
    recurring_failure: bool
    repair_count_18m: int
    complaint_count_6m: int
    total_spent_inr: int
    deterioration_rate: float
    ai_insight: str
    ai_recommendation: str
    accountability_gap: Optional[str] = None
    timeline: list[FailureEventOut]
    data_confidence: Optional[str] = None

    # Novel: full explainable score breakdown
    score_breakdown: Optional[dict] = None
    red_flags: list[str] = []
    repair_interval_analysis: Optional[dict] = None
    monsoon_analysis: Optional[dict] = None
    collusion_analysis: Optional[dict] = None
    budget_efficiency: Optional[dict] = None
    complaint_velocity: Optional[dict] = None


class RoadScanCreate(BaseModel):
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    road_id: Optional[int] = None


class RoadScanOut(BaseModel):
    id: int
    road_id: Optional[int]
    latitude: Optional[float]
    longitude: Optional[float]
    detected_condition: Optional[ConditionSeverity]
    detected_issues: list[str]
    confidence_score: Optional[float]
    ai_analysis_raw: Optional[str]
    created_at: Optional[datetime]
    model_config = {"from_attributes": True}


# ─────────────────────────────────────────
# Module 4 — Budgets
# ─────────────────────────────────────────

class BudgetCreate(BaseModel):
    road_id: int
    contractor_id: Optional[int] = None
    financial_year: str
    sanctioned_amount: int   # INR
    released_amount: int = 0
    spent_amount: int = 0
    purpose: Optional[str] = None
    fund_source: Optional[str] = None
    tender_number: Optional[str] = None
    work_order_date: Optional[datetime] = None
    completion_date: Optional[datetime] = None
    notes: Optional[str] = None


class BudgetOut(TimestampMixin):
    id: int
    road_id: int
    contractor_id: Optional[int]
    financial_year: str
    sanctioned_amount: int
    released_amount: int
    spent_amount: int
    utilisation_pct: float
    purpose: Optional[str]
    fund_source: Optional[str]
    tender_number: Optional[str]
    is_completed: bool


class BudgetTransparencyReport(BaseModel):
    road_id: int
    road_name: str
    total_sanctioned: int
    total_spent: int
    overspend: int
    budget_cycles: list[BudgetOut]
    efficiency_score: float     # sanctioned vs outcomes
    red_flags: list[str]        # e.g. "Spent 40% over budget with no improvement"


# ─────────────────────────────────────────
# Module 4 — Complaints
# ─────────────────────────────────────────

class ComplaintCreate(BaseModel):
    raw_description: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    road_id: Optional[int] = None


class ComplaintStatusUpdate(BaseModel):
    status: ComplaintStatus
    resolution_notes: Optional[str] = None


class ComplaintOut(TimestampMixin):
    id: int
    reference_number: str
    road_id: Optional[int]
    raw_description: str
    category: Optional[ComplaintCategory]
    severity: Optional[ConditionSeverity]
    ai_summary: Optional[str]
    ai_routing_reason: Optional[str]
    routed_to_name: Optional[str]
    routed_to_designation: Optional[str]
    routed_to_email: Optional[str]
    routed_to_department: Optional[str]
    status: ComplaintStatus


class ComplaintMineOut(ComplaintOut):
    road_name: Optional[str] = None


# ─────────────────────────────────────────
# Module 5 — Dashboard
# ─────────────────────────────────────────

class DashboardStats(BaseModel):
    total_roads: int
    high_risk_roads: int
    total_complaints: int
    pending_complaints: int
    total_contractors: int
    low_reliability_contractors: int
    total_budget_sanctioned_inr: int
    total_budget_spent_inr: int
    recurring_failure_roads: int
    average_risk_score: float = 0.0
    total_wasted_inr: int = 0


class HeatmapPoint(BaseModel):
    road_id: int
    road_name: str
    latitude: float
    longitude: float
    risk_score: float
    failure_risk: FailureRisk
    complaint_count: int


class ContractorLeaderboard(BaseModel):
    rank: int
    contractor: ContractorOut
    risk_label: str   # "High Risk", "Moderate", "Reliable"
