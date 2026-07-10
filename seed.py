"""
RoadLens AI — Demo Seed Script
Populates the database with realistic Ludhiana district data for the hackathon demo.

Run: python seed.py
"""

import asyncio
from datetime import datetime, timezone, timedelta

from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import engine, Base, AsyncSessionLocal
from app.models.models import (
    User, Contractor, Road, Budget, Repair, Complaint,
    FailureEvent, RoadType, ConditionSeverity, FailureRisk,
    RepairType, ComplaintStatus, ComplaintCategory, UserRole
)
from app.core.security import hash_password


async def seed():
    # Create tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as db:
        print("[START] Seeding RoadLens AI demo data...")

        # ── Users ────────────────────────────────────────
        admin = User(
            email="admin@roadlens.ai",
            hashed_password=hash_password("admin1234"),
            full_name="RoadLens Admin",
            role=UserRole.ADMIN,
        )
        engineer = User(
            email="engineer@pwd.punjab.gov.in",
            hashed_password=hash_password("engineer1234"),
            full_name="Er. Rajveer Singh",
            role=UserRole.ENGINEER,
        )
        citizen = User(
            email="citizen@gmail.com",
            hashed_password=hash_password("citizen1234"),
            full_name="Priya Sharma",
            role=UserRole.CITIZEN,
        )
        db.add_all([admin, engineer, citizen])
        await db.flush()

        # ── Contractors ──────────────────────────────────
        xyz = Contractor(
            name="XYZ Infra Pvt Ltd",
            registration_number="PB-CONT-2019-0042",
            contact_email="contracts@xyzinfra.in",
            contact_phone="+91-98765-43210",
            state="Punjab",
            district="Ludhiana",
            reliability_score=38.0,
            total_projects=7,
            failed_projects=4,
            total_complaints=89,
            unresolved_complaints=31,
            avg_deterioration_rate=2.3,
        )
        greenfield = Contractor(
            name="Greenfield Roads Co.",
            registration_number="PB-CONT-2020-0115",
            contact_email="ops@greenfieldroads.com",
            contact_phone="+91-98765-11111",
            state="Punjab",
            district="Ludhiana",
            reliability_score=61.0,
            total_projects=5,
            failed_projects=2,
            total_complaints=34,
            unresolved_complaints=8,
            avg_deterioration_rate=1.4,
        )
        pcw = Contractor(
            name="Punjab Civil Works",
            registration_number="PB-CONT-2017-0008",
            contact_email="info@pcworks.gov.in",
            contact_phone="+91-98765-99999",
            state="Punjab",
            district="Ludhiana",
            reliability_score=79.0,
            total_projects=12,
            failed_projects=2,
            total_complaints=21,
            unresolved_complaints=3,
            avg_deterioration_rate=0.9,
        )
        db.add_all([xyz, greenfield, pcw])
        await db.flush()

        # ── Roads ─────────────────────────────────────────
        road1 = Road(
            name="Model Town Link Road",
            road_code="LDH-MDR-042",
            road_type=RoadType.MDR,
            region="Ludhiana",
            district="Ludhiana",
            state="Punjab",
            latitude_start=30.9010,
            longitude_start=75.8573,
            latitude_end=30.9025,
            longitude_end=75.8620,
            length_km=1.2,
            current_condition=ConditionSeverity.CRITICAL,
            last_relaid_date=datetime(2023, 8, 15, tzinfo=timezone.utc),
            expected_lifespan_years=5.0,
            failure_risk=FailureRisk.VERY_HIGH,
            failure_risk_score=87.0,
            repair_count_18m=3,
            complaint_count_6m=23,
            deterioration_rate=2.3,
            recurring_failure=True,
            authority_name="Er. Harpreet Kaur",
            authority_designation="Executive Engineer",
            authority_email="ee.mdr.ludhiana@pwd.punjab.gov.in",
            authority_phone="+91-161-2401234",
            authority_department="Public Works Department, District Ludhiana",
            contractor_id=xyz.id,
        )
        road2 = Road(
            name="Ferozepur Road",
            road_code="LDH-SH-007",
            road_type=RoadType.SH,
            region="Ludhiana",
            district="Ludhiana",
            state="Punjab",
            latitude_start=30.8950,
            longitude_start=75.8400,
            latitude_end=30.8800,
            longitude_end=75.8100,
            length_km=3.8,
            current_condition=ConditionSeverity.POOR,
            last_relaid_date=datetime(2022, 11, 1, tzinfo=timezone.utc),
            expected_lifespan_years=7.0,
            failure_risk=FailureRisk.HIGH,
            failure_risk_score=64.0,
            repair_count_18m=2,
            complaint_count_6m=15,
            deterioration_rate=1.6,
            recurring_failure=False,
            authority_name="Er. Sukhwinder Gill",
            authority_designation="Chief Engineer",
            authority_email="ce.sh.punjab@pwd.punjab.gov.in",
            authority_phone="+91-161-2405678",
            authority_department="Public Works Department (State)",
            contractor_id=greenfield.id,
        )
        road3 = Road(
            name="Pakhowal Road",
            road_code="LDH-MDR-018",
            road_type=RoadType.MDR,
            region="Ludhiana",
            district="Ludhiana",
            state="Punjab",
            latitude_start=30.9200,
            longitude_start=75.8700,
            latitude_end=30.9350,
            longitude_end=75.8800,
            length_km=2.1,
            current_condition=ConditionSeverity.FAIR,
            last_relaid_date=datetime(2024, 3, 10, tzinfo=timezone.utc),
            expected_lifespan_years=5.0,
            failure_risk=FailureRisk.LOW,
            failure_risk_score=22.0,
            repair_count_18m=0,
            complaint_count_6m=3,
            deterioration_rate=0.8,
            recurring_failure=False,
            authority_name="Er. Harpreet Kaur",
            authority_designation="Executive Engineer",
            authority_email="ee.mdr.ludhiana@pwd.punjab.gov.in",
            authority_phone="+91-161-2401234",
            authority_department="Public Works Department, District Ludhiana",
            contractor_id=pcw.id,
        )
        db.add_all([road1, road2, road3])
        await db.flush()

        # ── Budgets ──────────────────────────────────────
        b1a = Budget(
            road_id=road1.id, contractor_id=xyz.id,
            financial_year="2023-24",
            sanctioned_amount=4800000,    # ₹48 lakh
            released_amount=4800000,
            spent_amount=5120000,         # ₹51.2 lakh — overspend
            utilisation_pct=106.7,
            purpose="Full relaying — bituminous surface",
            fund_source="PWD State Fund",
            tender_number="PWD/LDH/MDR/2023/042",
            work_order_date=datetime(2023, 6, 1, tzinfo=timezone.utc),
            completion_date=datetime(2023, 8, 15, tzinfo=timezone.utc),
            is_completed=True,
        )
        b1b = Budget(
            road_id=road1.id, contractor_id=xyz.id,
            financial_year="2024-25",
            sanctioned_amount=1600000,    # ₹16 lakh (patches)
            released_amount=1600000,
            spent_amount=1620000,
            utilisation_pct=101.25,
            purpose="Emergency pothole patching — post monsoon",
            fund_source="PWD Emergency Fund",
            tender_number="PWD/LDH/MDR/2024/042-E",
            work_order_date=datetime(2024, 8, 1, tzinfo=timezone.utc),
            is_completed=False,
        )
        b2 = Budget(
            road_id=road2.id, contractor_id=greenfield.id,
            financial_year="2022-23",
            sanctioned_amount=12000000,   # ₹1.2 crore
            released_amount=12000000,
            spent_amount=11800000,
            utilisation_pct=98.3,
            purpose="Resurfacing — SH standard",
            fund_source="PMGSY Phase III",
            tender_number="PMGSY/LDH/SH/2022/007",
            work_order_date=datetime(2022, 8, 15, tzinfo=timezone.utc),
            completion_date=datetime(2022, 11, 1, tzinfo=timezone.utc),
            is_completed=True,
        )
        db.add_all([b1a, b1b, b2])
        await db.flush()

        # ── Repairs ──────────────────────────────────────
        repairs = [
            Repair(
                road_id=road1.id, contractor_id=xyz.id, budget_id=b1a.id,
                repair_type=RepairType.FULL_RELAYING,
                repair_date=datetime(2023, 8, 15, tzinfo=timezone.utc),
                cost_inr=5120000,
                condition_before=ConditionSeverity.CRITICAL,
                condition_after=ConditionSeverity.GOOD,
                description="Full bituminous relaying, 1.2km stretch",
            ),
            Repair(
                road_id=road1.id, contractor_id=xyz.id,
                repair_type=RepairType.EMERGENCY_REPAIR,
                repair_date=datetime(2024, 2, 10, tzinfo=timezone.utc),
                cost_inr=620000,
                condition_before=ConditionSeverity.POOR,
                condition_after=ConditionSeverity.FAIR,
                description="Emergency patching — 14 large potholes",
                is_emergency=True,
            ),
            Repair(
                road_id=road1.id, contractor_id=xyz.id, budget_id=b1b.id,
                repair_type=RepairType.PATCH_WORK,
                repair_date=datetime(2024, 9, 20, tzinfo=timezone.utc),
                cost_inr=980000,
                condition_before=ConditionSeverity.CRITICAL,
                condition_after=ConditionSeverity.POOR,
                description="Partial resurfacing — monsoon damage, same contractor",
            ),
        ]
        db.add_all(repairs)
        await db.flush()

        # ── Failure Event Timeline (road1) ───────────────
        events = [
            FailureEvent(
                road_id=road1.id,
                event_date=datetime(2023, 8, 15, tzinfo=timezone.utc),
                event_type="REPAIR",
                description="Full relaying completed — ₹51.2L spent",
                cost_inr=5120000,
                severity=ConditionSeverity.GOOD,
                source="contractor_report",
            ),
            FailureEvent(
                road_id=road1.id,
                event_date=datetime(2023, 11, 3, tzinfo=timezone.utc),
                event_type="COMPLAINT_SPIKE",
                description="12 citizen complaints in November — surface cracking",
                cost_inr=0,
                severity=ConditionSeverity.FAIR,
                source="citizen_report",
            ),
            FailureEvent(
                road_id=road1.id,
                event_date=datetime(2024, 2, 10, tzinfo=timezone.utc),
                event_type="REPAIR",
                description="Emergency patch — 14 potholes, ₹6.2L additional",
                cost_inr=620000,
                severity=ConditionSeverity.FAIR,
                source="contractor_report",
            ),
            FailureEvent(
                road_id=road1.id,
                event_date=datetime(2024, 6, 15, tzinfo=timezone.utc),
                event_type="COMPLAINT_SPIKE",
                description="31 complaints — pothole spike post-monsoon",
                cost_inr=0,
                severity=ConditionSeverity.POOR,
                source="citizen_report",
            ),
            FailureEvent(
                road_id=road1.id,
                event_date=datetime(2024, 9, 20, tzinfo=timezone.utc),
                event_type="REPAIR",
                description="Partial repair ₹9.8L — same contractor, same failure pattern",
                cost_inr=980000,
                severity=ConditionSeverity.POOR,
                source="contractor_report",
            ),
            FailureEvent(
                road_id=road1.id,
                event_date=datetime(2025, 1, 8, tzinfo=timezone.utc),
                event_type="DETERIORATION",
                description="AI scan: severe deterioration detected — failure risk VERY HIGH (87/100)",
                cost_inr=0,
                severity=ConditionSeverity.CRITICAL,
                source="roadlens_scan",
            ),
        ]
        db.add_all(events)
        await db.flush()

        # ── Complaints ───────────────────────────────────
        complaints_data = [
            Complaint(
                reference_number="RL-2025-00001",
                road_id=road1.id,
                user_id=citizen.id,
                raw_description="Huge potholes near Model Town market. My two-wheeler got damaged.",
                latitude=30.9015,
                longitude=75.8590,
                category=ComplaintCategory.POTHOLE,
                severity=ConditionSeverity.CRITICAL,
                ai_summary=(
                    "Citizen reports multiple large potholes on Model Town Link Road causing "
                    "vehicular damage. Road surface has critically deteriorated despite recent "
                    "repair work completed in August 2023 under contract PWD/LDH/MDR/2023/042."
                ),
                ai_routing_reason="MDR road under PWD jurisdiction; recurring failure pattern warrants Executive Engineer escalation.",
                routed_to_name="Er. Harpreet Kaur",
                routed_to_designation="Executive Engineer",
                routed_to_email="ee.mdr.ludhiana@pwd.punjab.gov.in",
                routed_to_department="Public Works Department, District Ludhiana",
                status=ComplaintStatus.ROUTED,
            ),
            Complaint(
                reference_number="RL-2025-00002",
                road_id=road1.id,
                raw_description="Water logging on road after rain. Road has completely broken down.",
                latitude=30.9020,
                longitude=75.8600,
                category=ComplaintCategory.WATERLOGGING,
                severity=ConditionSeverity.POOR,
                ai_summary=(
                    "Severe waterlogging reported on Model Town Link Road, indicating drainage "
                    "system failure concurrent with surface deterioration. Third complaint of this "
                    "nature in 6 months."
                ),
                ai_routing_reason="Waterlogging combined with surface failure — dual jurisdiction PWD + Municipal Corporation.",
                routed_to_name="Er. Harpreet Kaur",
                routed_to_designation="Executive Engineer",
                routed_to_email="ee.mdr.ludhiana@pwd.punjab.gov.in",
                routed_to_department="Public Works Department, District Ludhiana",
                status=ComplaintStatus.ACKNOWLEDGED,
            ),
        ]
        db.add_all(complaints_data)
        await db.commit()

        print("[SUCCESS] Seed complete!")
        print()
        print("  Demo credentials:")
        print("  Admin:    admin@roadlens.ai / admin1234")
        print("  Engineer: engineer@pwd.punjab.gov.in / engineer1234")
        print("  Citizen:  citizen@gmail.com / citizen1234")
        print()
        print("  Key demo road: LDH-MDR-042 (Model Town Link Road)")
        print("  GET /api/v1/intelligence/roads/1/insight  <- the 'wow moment'")


if __name__ == "__main__":
    asyncio.run(seed())
