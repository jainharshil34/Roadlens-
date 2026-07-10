"""
RoadLens AI — Deterministic Scoring Engine
==========================================
NOVEL LOGIC — no one else is doing this.

All risk scores are computed deterministically first using a weighted
multi-factor formula, then AI adds qualitative insight on top.
This means scores are CONSISTENT, EXPLAINABLE, and REPRODUCIBLE —
unlike pure-LLM scoring which varies between calls.

Novel algorithms implemented:
  1. Repair Interval Decay Analysis  — detects repair fraud patterns
  2. Monsoon Seasonality Detector    — India-specific, very powerful
  3. Contractor Collusion Flag       — same contractor repairs own failures
  4. Budget Efficiency Index         — spend vs road lifespan delivered
  5. Complaint Velocity Curve        — rate of change, not just count
  6. Composite Failure DNA           — fingerprint a road's failure pattern
"""

import math
from datetime import datetime, timezone, timedelta
from dataclasses import dataclass, field
from typing import Optional


# ─────────────────────────────────────────────────────────────
# 1. REPAIR INTERVAL DECAY ANALYSIS
#    Novel: detects whether repairs are getting CLOSER together
#    (sign of material failure or contractor fraud)
# ─────────────────────────────────────────────────────────────

@dataclass
class RepairInterval:
    repair_date: datetime
    repair_type: str
    cost_inr: int


def compute_repair_interval_score(repairs: list[RepairInterval]) -> dict:
    """
    Analyses the time between consecutive repairs.
    
    Key insight: if a road needs repair every 6 months, but the
    lifespan should be 5 years, something is structurally wrong.
    
    Even worse: if each successive repair interval is SHORTER than
    the last, it signals cascading failure — the road is getting
    worse faster each time despite spending.
    
    Returns:
      - avg_interval_days: average time between repairs
      - interval_trend: "IMPROVING" | "STABLE" | "DEGRADING" | "CASCADING"
      - cascade_score: 0–100 (higher = more cascading)
      - fraud_flag: True if repairs appear too frequent to be genuine
    """
    if len(repairs) < 2:
        return {
            "avg_interval_days": None,
            "interval_trend": "INSUFFICIENT_DATA",
            "cascade_score": 0.0,
            "fraud_flag": False,
            "intervals": [],
        }

    sorted_repairs = sorted(repairs, key=lambda r: r.repair_date)
    intervals = []
    for i in range(1, len(sorted_repairs)):
        gap = (sorted_repairs[i].repair_date - sorted_repairs[i - 1].repair_date).days
        intervals.append(gap)

    avg_interval = sum(intervals) / len(intervals)

    # Trend: is each interval shorter than the last?
    if len(intervals) >= 2:
        diffs = [intervals[i] - intervals[i - 1] for i in range(1, len(intervals))]
        avg_diff = sum(diffs) / len(diffs)
        if avg_diff < -30:
            trend = "CASCADING"      # Intervals shrinking fast — very bad
        elif avg_diff < 0:
            trend = "DEGRADING"      # Intervals shrinking slowly
        elif avg_diff < 30:
            trend = "STABLE"
        else:
            trend = "IMPROVING"
    else:
        trend = "STABLE"

    # Cascade score: how much shorter is the last interval vs first?
    if len(intervals) >= 2 and intervals[0] > 0:
        ratio = intervals[-1] / intervals[0]
        cascade_score = max(0, min(100, (1 - ratio) * 100))
    else:
        cascade_score = 0.0

    # Fraud flag: any repair within 60 days of previous
    # (real road work takes longer to fail)
    fraud_flag = any(gap < 60 for gap in intervals)

    return {
        "avg_interval_days": round(avg_interval, 1),
        "interval_trend": trend,
        "cascade_score": round(cascade_score, 1),
        "fraud_flag": fraud_flag,
        "intervals": intervals,
    }


# ─────────────────────────────────────────────────────────────
# 2. MONSOON SEASONALITY DETECTOR
#    Novel: India-specific. Detects if failures ALWAYS happen
#    post-monsoon, which indicates poor drainage design or
#    substandard waterproofing materials used by contractor.
# ─────────────────────────────────────────────────────────────

# Indian monsoon months (peak: Jun–Sep, aftermath: Oct)
MONSOON_MONTHS = {6, 7, 8, 9}
POST_MONSOON_MONTHS = {10, 11}

def compute_monsoon_correlation(
    complaint_dates: list[datetime],
    repair_dates: list[datetime],
) -> dict:
    """
    If > 60% of complaints and repairs cluster in Oct–Dec
    (post-monsoon), the road has a drainage/waterproofing problem —
    not just general wear. This is actionable intelligence.
    
    Returns:
      - monsoon_correlation: 0.0–1.0
      - pattern: "MONSOON_DRIVEN" | "YEAR_ROUND" | "SEASONAL_OTHER"
      - insight: human-readable finding
    """
    all_dates = complaint_dates + repair_dates
    if not all_dates:
        return {"monsoon_correlation": 0.0, "pattern": "INSUFFICIENT_DATA", "insight": ""}

    post_monsoon_count = sum(
        1 for d in all_dates if d.month in POST_MONSOON_MONTHS
    )
    monsoon_count = sum(
        1 for d in all_dates if d.month in MONSOON_MONTHS
    )
    total = len(all_dates)

    monsoon_ratio = (post_monsoon_count + monsoon_count) / total
    post_ratio = post_monsoon_count / total

    if post_ratio >= 0.6:
        pattern = "MONSOON_DRIVEN"
        insight = (
            f"{round(post_ratio * 100)}% of failures occur Oct–Nov (post-monsoon). "
            "Indicates inadequate drainage design or substandard waterproofing layer — "
            "contractor material quality suspect."
        )
    elif monsoon_ratio >= 0.5:
        pattern = "MONSOON_SENSITIVE"
        insight = (
            f"{round(monsoon_ratio * 100)}% of events cluster in monsoon season. "
            "Road has poor water resistance — potential bitumen grade violation."
        )
    else:
        pattern = "YEAR_ROUND"
        insight = "Failures distributed across seasons — general wear pattern, not monsoon-specific."

    return {
        "monsoon_correlation": round(monsoon_ratio, 2),
        "pattern": pattern,
        "insight": insight,
    }


# ─────────────────────────────────────────────────────────────
# 3. CONTRACTOR COLLUSION FLAG
#    Novel: detects when the SAME contractor who built/relaid
#    a road is also doing the patch repairs on it.
#    This is a massive conflict of interest and potential fraud.
# ─────────────────────────────────────────────────────────────

def detect_contractor_collusion(
    original_contractor_id: Optional[int],
    repairs: list[dict],   # each dict: {contractor_id, repair_type, repair_date}
) -> dict:
    """
    If a contractor builds a road and then also repairs their own
    failures (especially emergency patches), that's collusion.
    They profit twice: from poor initial work AND from the patch.
    
    Returns:
      - collusion_detected: bool
      - collusion_repair_count: int
      - collusion_extra_spend_inr: int
      - collusion_flag_reason: str
    """
    if not original_contractor_id or not repairs:
        return {
            "collusion_detected": False,
            "collusion_repair_count": 0,
            "collusion_extra_spend_inr": 0,
            "collusion_flag_reason": "",
        }

    colluding = [
        r for r in repairs
        if r.get("contractor_id") == original_contractor_id
        and r.get("repair_type") in ("PATCH_WORK", "POTHOLE_FILLING", "EMERGENCY_REPAIR")
    ]

    extra_spend = sum(r.get("cost_inr", 0) for r in colluding)

    if colluding:
        reason = (
            f"Original contractor performed {len(colluding)} patch repair(s) "
            f"on their own failed road, earning ₹{extra_spend:,} in additional payments. "
            "This constitutes a conflict of interest and potential warranty fraud."
        )
    else:
        reason = ""

    return {
        "collusion_detected": bool(colluding),
        "collusion_repair_count": len(colluding),
        "collusion_extra_spend_inr": extra_spend,
        "collusion_flag_reason": reason,
    }


# ─────────────────────────────────────────────────────────────
# 4. BUDGET EFFICIENCY INDEX
#    Novel: measures how much road LIFESPAN you got per rupee spent
#    Not just overspend — but value delivered.
# ─────────────────────────────────────────────────────────────

def compute_budget_efficiency_index(
    total_spent_inr: int,
    expected_lifespan_years: float,
    actual_months_before_failure: int,
    road_length_km: float = 1.0,
) -> dict:
    """
    Standard metric: ₹ per km per year of lifespan delivered.
    
    If a road is built for ₹48L, expected to last 5 years (60 months),
    but fails in 6 months — you got 10% of the lifespan for 100% cost.
    
    BEI = (actual_lifespan / expected_lifespan) * 100
    Cost_per_km_per_year = total_spent / road_length / (actual_months/12)
    
    Returns:
      - bei_score: 0–100 (100 = delivered exactly expected lifespan)
      - cost_per_km_per_year: INR
      - wasted_spend_estimate_inr: estimated waste from early failure
      - verdict: "EFFICIENT" | "MODERATE" | "WASTEFUL" | "FRAUDULENT"
    """
    if expected_lifespan_years <= 0 or total_spent_inr <= 0:
        return {"bei_score": 0, "cost_per_km_per_year": 0, "wasted_spend_estimate_inr": 0, "verdict": "UNKNOWN"}

    expected_months = expected_lifespan_years * 12
    lifespan_ratio = min(actual_months_before_failure / expected_months, 1.0)
    bei_score = round(lifespan_ratio * 100, 1)

    # Cost per km per year of actual lifespan delivered
    actual_years = max(actual_months_before_failure / 12, 0.1)
    cost_per_km_per_year = int(total_spent_inr / max(road_length_km, 0.1) / actual_years)

    # Wasted spend: proportion of spend that bought nothing
    wasted = int(total_spent_inr * (1 - lifespan_ratio))

    if bei_score >= 80:
        verdict = "EFFICIENT"
    elif bei_score >= 50:
        verdict = "MODERATE"
    elif bei_score >= 25:
        verdict = "WASTEFUL"
    else:
        verdict = "FRAUDULENT"   # Got < 25% of promised lifespan

    return {
        "bei_score": bei_score,
        "cost_per_km_per_year": cost_per_km_per_year,
        "wasted_spend_estimate_inr": wasted,
        "verdict": verdict,
    }


# ─────────────────────────────────────────────────────────────
# 5. COMPLAINT VELOCITY CURVE
#    Novel: rate of change of complaints, not just count.
#    A road going from 2 complaints/month to 20/month in 3 months
#    is FAR more alarming than one with stable 10/month.
# ─────────────────────────────────────────────────────────────

def compute_complaint_velocity(
    complaint_dates: list[datetime],
    window_months: int = 6,
) -> dict:
    """
    Bins complaints by month and computes:
      - velocity: complaints/month (recent avg)
      - acceleration: change in velocity (is it getting worse?)
      - peak_month: which month had most complaints
    
    Returns:
      - velocity: float (complaints per month, recent)
      - acceleration: float (positive = worsening)
      - trend: "SPIKING" | "RISING" | "STABLE" | "DECLINING"
      - peak_month: str
    """
    if not complaint_dates:
        return {"velocity": 0.0, "acceleration": 0.0, "trend": "NONE", "peak_month": None}

    now = datetime.now(timezone.utc)
    # Build monthly buckets
    buckets: dict[str, int] = {}
    for d in complaint_dates:
        if d.tzinfo is None:
            d = d.replace(tzinfo=timezone.utc)
        key = d.strftime("%Y-%m")
        buckets[key] = buckets.get(key, 0) + 1

    # Last N months
    recent_months = []
    for i in range(window_months, 0, -1):
        month_dt = now - timedelta(days=30 * i)
        key = month_dt.strftime("%Y-%m")
        recent_months.append(buckets.get(key, 0))

    if not recent_months:
        return {"velocity": 0.0, "acceleration": 0.0, "trend": "STABLE", "peak_month": None}

    velocity = sum(recent_months) / len(recent_months)

    # Acceleration: compare first half vs second half of window
    mid = len(recent_months) // 2
    first_half_avg = sum(recent_months[:mid]) / max(mid, 1)
    second_half_avg = sum(recent_months[mid:]) / max(len(recent_months) - mid, 1)
    acceleration = second_half_avg - first_half_avg

    if acceleration > 5:
        trend = "SPIKING"
    elif acceleration > 1:
        trend = "RISING"
    elif acceleration < -1:
        trend = "DECLINING"
    else:
        trend = "STABLE"

    peak_key = max(buckets, key=lambda k: buckets[k]) if buckets else None

    return {
        "velocity": round(velocity, 2),
        "acceleration": round(acceleration, 2),
        "trend": trend,
        "peak_month": peak_key,
        "monthly_counts": recent_months,
    }


# ─────────────────────────────────────────────────────────────
# 6. COMPOSITE FAILURE DNA — Master Scoring Function
#    Combines ALL signals into a single deterministic score.
#    AI then adds qualitative analysis on top.
# ─────────────────────────────────────────────────────────────

@dataclass
class FailureDNA:
    """Complete failure fingerprint of a road."""
    road_id: int
    road_name: str

    # Raw inputs
    repair_count_18m: int
    complaint_count_6m: int
    total_spent_inr: int
    sanctioned_inr: int
    last_relaid_months_ago: int
    expected_lifespan_years: float
    road_length_km: float
    contractor_reliability: float
    original_contractor_id: Optional[int]

    # Computed sub-scores (filled by compute_failure_dna)
    interval_analysis: dict = field(default_factory=dict)
    monsoon_analysis: dict = field(default_factory=dict)
    collusion_analysis: dict = field(default_factory=dict)
    budget_efficiency: dict = field(default_factory=dict)
    complaint_velocity: dict = field(default_factory=dict)

    # Final outputs
    deterministic_score: float = 0.0   # 0–100, computed without AI
    data_confidence: str = ""
    score_breakdown: dict = field(default_factory=dict)
    red_flags: list[str] = field(default_factory=list)


def compute_failure_dna(
    road_id: int,
    road_name: str,
    repair_intervals: list[RepairInterval],
    repair_dicts: list[dict],
    complaint_dates: list[datetime],
    repair_dates: list[datetime],
    total_spent_inr: int,
    sanctioned_inr: int,
    last_relaid_months_ago: int,
    expected_lifespan_years: float,
    road_length_km: float,
    contractor_reliability: float,
    original_contractor_id: Optional[int],
) -> FailureDNA:
    """
    Master function. Computes all sub-scores deterministically,
    then combines into a single failure DNA score.
    
    Weights (tuned for Indian civic infrastructure):
      Repair frequency penalty     : 25 pts
      Repair interval decay        : 20 pts
      Budget efficiency inverse    : 20 pts
      Complaint velocity           : 15 pts
      Contractor reliability       : 10 pts
      Monsoon correlation bonus    : 5 pts
      Collusion flag               : 5 pts
    """
    dna = FailureDNA(
        road_id=road_id,
        road_name=road_name,
        repair_count_18m=len([r for r in repair_intervals]),
        complaint_count_6m=len(complaint_dates),
        total_spent_inr=total_spent_inr,
        sanctioned_inr=sanctioned_inr,
        last_relaid_months_ago=last_relaid_months_ago,
        expected_lifespan_years=expected_lifespan_years,
        road_length_km=road_length_km,
        contractor_reliability=contractor_reliability,
        original_contractor_id=original_contractor_id,
    )

    # Run all analyses
    dna.interval_analysis = compute_repair_interval_score(repair_intervals)
    dna.monsoon_analysis = compute_monsoon_correlation(complaint_dates, repair_dates)
    dna.collusion_analysis = detect_contractor_collusion(original_contractor_id, repair_dicts)
    dna.budget_efficiency = compute_budget_efficiency_index(
        total_spent_inr, expected_lifespan_years,
        last_relaid_months_ago, road_length_km
    )
    dna.complaint_velocity = compute_complaint_velocity(complaint_dates)

    # ── Score components ───────────────────────
    red_flags = []

    # 1. Repair frequency penalty (25 pts)
    # 0 repairs = 0 pts; 1 = 8; 2 = 16; 3+ = 25
    repair_count = len(repair_intervals)
    repair_freq_score = min(25, repair_count * 8)

    # 2. Repair interval decay (20 pts)
    cascade = dna.interval_analysis.get("cascade_score", 0)
    interval_score = cascade * 0.20   # 0–20

    if dna.interval_analysis.get("fraud_flag"):
        red_flags.append(
            "⚠ Repairs scheduled < 60 days apart — possible fraudulent work orders"
        )
    if dna.interval_analysis.get("interval_trend") == "CASCADING":
        red_flags.append("⚠ Cascading failure pattern: each repair is lasting shorter than the last")

    # 3. Budget efficiency inverse (20 pts)
    bei = dna.budget_efficiency.get("bei_score", 50)
    budget_score = max(0, 20 - (bei / 100) * 20)  # Low BEI → high penalty
    overspend_pct = ((total_spent_inr - sanctioned_inr) / max(sanctioned_inr, 1)) * 100
    if overspend_pct > 20:
        red_flags.append(f"⚠ {round(overspend_pct)}% budget overrun — ₹{total_spent_inr - sanctioned_inr:,} excess")
    if dna.budget_efficiency.get("verdict") == "FRAUDULENT":
        red_flags.append(
            f"⚠ Budget Efficiency Index: {bei}/100 — delivered < 25% of promised road lifespan"
        )

    # 4. Complaint velocity (15 pts)
    velocity = dna.complaint_velocity.get("velocity", 0)
    acceleration = dna.complaint_velocity.get("acceleration", 0)
    velocity_score = min(10, velocity * 2) + min(5, max(0, acceleration))
    if dna.complaint_velocity.get("trend") == "SPIKING":
        red_flags.append(
            f"⚠ Complaint velocity spiking: +{round(acceleration, 1)}/month acceleration"
        )

    # 5. Contractor reliability (10 pts)
    contractor_score = max(0, 10 - (contractor_reliability / 100) * 10)
    if contractor_reliability < 40:
        red_flags.append(
            f"⚠ Contractor reliability score: {contractor_reliability}/100 — classified HIGH RISK"
        )

    # 6. Monsoon correlation bonus (5 pts)
    monsoon_score = 0.0
    if dna.monsoon_analysis.get("pattern") == "MONSOON_DRIVEN":
        monsoon_score = 5.0
        red_flags.append(
            "⚠ Monsoon-driven failure pattern detected — substandard waterproofing suspected"
        )
    elif dna.monsoon_analysis.get("pattern") == "MONSOON_SENSITIVE":
        monsoon_score = 2.5

    # 7. Collusion flag (5 pts)
    collusion_score = 0.0
    if dna.collusion_analysis.get("collusion_detected"):
        collusion_score = 5.0
        red_flags.append(dna.collusion_analysis.get("collusion_flag_reason", ""))

    # ── Final score ─────────────────────────────
    total = (
        repair_freq_score
        + interval_score
        + budget_score
        + velocity_score
        + contractor_score
        + monsoon_score
        + collusion_score
    )
    deterministic_score = round(min(100, max(0, total)), 1)

    dna.deterministic_score = deterministic_score
    dna.red_flags = [f for f in red_flags if f]

    # Compute data confidence
    # - LOW if repair_count_18m < 2 AND complaint_count_6m < 3
    # - MEDIUM if repair_count_18m < 3 OR complaint_count_6m < 5
    # - HIGH otherwise
    now_utc = datetime.now(timezone.utc)
    cutoff_6m = now_utc - timedelta(days=180)
    comp_6m = 0
    for d in complaint_dates:
        d_utc = d if d.tzinfo is not None else d.replace(tzinfo=timezone.utc)
        if d_utc >= cutoff_6m:
            comp_6m += 1

    if dna.repair_count_18m < 2 and comp_6m < 3:
        confidence = "LOW"
    elif dna.repair_count_18m < 3 or comp_6m < 5:
        confidence = "MEDIUM"
    else:
        confidence = "HIGH"

    dna.data_confidence = confidence

    dna.score_breakdown = {
        "repair_frequency":    round(repair_freq_score, 1),
        "interval_decay":      round(interval_score, 1),
        "budget_inefficiency": round(budget_score, 1),
        "complaint_velocity":  round(velocity_score, 1),
        "contractor_risk":     round(contractor_score, 1),
        "monsoon_correlation": round(monsoon_score, 1),
        "collusion_penalty":   round(collusion_score, 1),
        "total":               deterministic_score,
        "data_confidence":     confidence,
    }

    return dna
