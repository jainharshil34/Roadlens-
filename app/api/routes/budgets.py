"""
RoadLens AI — Budget Routes
Module 4: Budget Transparency
"""

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.core.security import get_current_user_id
from app.models.models import Budget
from app.schemas.schemas import BudgetCreate, BudgetOut, BudgetTransparencyReport
from app.services.dashboard_service import get_budget_transparency_report

router = APIRouter(prefix="/budgets", tags=["Budgets — Module 4"])


@router.post("", response_model=BudgetOut, status_code=201)
async def add_budget(
    data: BudgetCreate,
    db: AsyncSession = Depends(get_db),
    _: int = Depends(get_current_user_id),
):
    """Record a budget allocation for a road project."""
    # Compute utilisation percentage
    utilisation = 0.0
    if data.sanctioned_amount > 0:
        utilisation = round((data.spent_amount / data.sanctioned_amount) * 100, 2)

    budget = Budget(**data.model_dump(), utilisation_pct=utilisation)
    db.add(budget)
    await db.flush()
    await db.refresh(budget)
    return budget


@router.get("/road/{road_id}", response_model=list[BudgetOut])
async def get_road_budgets(
    road_id: int,
    db: AsyncSession = Depends(get_db),
):
    """All budget records for a specific road, ordered by financial year."""
    result = await db.execute(
        select(Budget)
        .where(Budget.road_id == road_id)
        .order_by(Budget.financial_year)
    )
    return result.scalars().all()


@router.get("/road/{road_id}/transparency", response_model=BudgetTransparencyReport)
async def get_transparency_report(
    road_id: int,
    db: AsyncSession = Depends(get_db),
):
    """
    Full budget transparency report for a road.
    Shows total sanctioned vs spent, efficiency score, and red flags.
    The 'show me the money' feature of the dashboard.
    """
    return await get_budget_transparency_report(db, road_id)


@router.patch("/{budget_id}", response_model=BudgetOut)
async def update_budget(
    budget_id: int,
    spent_amount: int | None = None,
    released_amount: int | None = None,
    is_completed: bool | None = None,
    db: AsyncSession = Depends(get_db),
    _: int = Depends(get_current_user_id),
):
    """Update actual spend/release figures on a budget record."""
    result = await db.execute(select(Budget).where(Budget.id == budget_id))
    budget = result.scalar_one_or_none()
    if not budget:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Budget record not found")

    if spent_amount is not None:
        budget.spent_amount = spent_amount
    if released_amount is not None:
        budget.released_amount = released_amount
    if is_completed is not None:
        budget.is_completed = is_completed

    if budget.sanctioned_amount > 0:
        budget.utilisation_pct = round(
            (budget.spent_amount / budget.sanctioned_amount) * 100, 2
        )

    await db.flush()
    await db.refresh(budget)
    return budget


@router.get("/road/{road_id}/rti-draft")
async def get_rti_draft(
    road_id: int,
    db: AsyncSession = Depends(get_db),
    _: int = Depends(get_current_user_id),
):
    """
    Generate a formatted Right to Information (RTI) letter pre-filled
    with road project budget, contractor, and authority data from DB.
    """
    from sqlalchemy.orm import selectinload
    from app.models.models import Road
    from app.services.ai_service import _ai, _safe_json
    from app.core.country_config import get_country_config
    from datetime import datetime

    # 1. Fetch road with contractor and budgets loaded
    road_result = await db.execute(
        select(Road)
        .options(selectinload(Road.contractor), selectinload(Road.budgets))
        .where(Road.id == road_id)
    )
    road = road_result.scalar_one_or_none()
    if not road:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Road not found")

    # 2. Compute budget parameters
    total_sanctioned = sum(b.sanctioned_amount for b in road.budgets)
    total_spent = sum(b.spent_amount for b in road.budgets)
    utilization_pct = round((total_spent / total_sanctioned) * 100, 2) if total_sanctioned > 0 else 0.0
    contractor_name = road.contractor.name if road.contractor else "Unknown Contractor"

    # 3. Format budget cycles details
    budget_details_str = ""
    for idx, b in enumerate(road.budgets, 1):
        work_order_str = b.work_order_date.strftime("%Y-%m-%d") if b.work_order_date else "N/A"
        completion_str = b.completion_date.strftime("%Y-%m-%d") if b.completion_date else ("Ongoing" if not b.is_completed else "Completed")
        budget_details_str += (
            f"   - Cycle {idx} ({b.financial_year}): "
            f"Sanctioned: Rs. {b.sanctioned_amount:,}, "
            f"Spent: Rs. {b.spent_amount:,}, "
            f"Work Order Date: {work_order_str}, "
            f"Completion Date: {completion_str}, "
            f"Tender Number: {b.tender_number or 'N/A'}\n"
        )

    # 4. Resolve authority lookup
    country_code = "IN"
    if road.country == "Kenya":
        country_code = "KE"
    elif road.country == "Brazil":
        country_code = "BR"

    config = get_country_config(country_code)
    road_type = road.road_type.value if hasattr(road.road_type, "value") else road.road_type
    default_type = next(iter(config.road_types.keys()))
    road_type_info = config.road_types.get(road_type, config.road_types.get(default_type))

    authority_name = road.authority_name or road_type_info["authority_name"]
    authority_dept = road.authority_department or road_type_info["authority_dept"]

    # 5. Call AI for qualitative framing sentences
    ai_prompt = (
        f"Write one or two professional, brief sentences framing an official RTI (Right to Information) request. "
        f"The road is '{road.name}' (current condition: '{road.current_condition.value}'). "
        f"It has required {road.repair_count_18m} repairs in the last 18 months and has accumulated {road.complaint_count_6m} citizen complaints. "
        f"Focus on requesting public accountability for the recurring failure and spend transparency. "
        f"Respond ONLY with valid JSON in this format: "
        f'{{"framing_sentences": "<sentences>"}}'
    )

    try:
        raw_response = await _ai(ai_prompt, "You are a civic activist drafting an RTI letter.", max_tokens=150)
        parsed = _safe_json(raw_response)
        framing = parsed.get("framing_sentences", "")
    except Exception:
        framing = ""

    if not framing:
        framing = (
            f"Given that this road segment has required {road.repair_count_18m} repair(s) over the last 18 months "
            f"and has accumulated {road.complaint_count_6m} citizen complaints, there is significant concern "
            f"regarding the quality of works, materials utilized, and execution of public funds."
        )

    # 6. Format the RTI Request Letter using f-string template (ensuring factual data is exact)
    current_date = datetime.now().strftime("%Y-%m-%d")
    letter = f"""To,
The Public Information Officer / {authority_name}
Department: {authority_dept}
Location: {road.district or road.region or "District"}, {road.state or "State"}

Subject: Request for Information under Section 6(1) of the Right to Information Act, 2005.

Dear Sir/Madam,

I am writing as a concerned citizen to request information regarding the construction, relaying, and maintenance works executed on the road segment detailed below.

1. Particulars of the Road Segment:
   - Road Name: {road.name}
   - Road Code: {road.road_code or "N/A"}
   - Road Type: {road.road_type.value if hasattr(road.road_type, "value") else road.road_type}
   - Location/Region: {road.region}, {road.state or "Punjab"}

2. Financial & Contractor Records (as per Public Database):
   - Contractor Name: {contractor_name}
   - Overall Sanctioned Amount: Rs. {total_sanctioned:,}
   - Overall Spent Amount: Rs. {total_spent:,} (Utilization: {utilization_pct}%)
   - Budget Cycles Logged:
{budget_details_str or "   - No budget cycles logged."}
3. Statement of Civic Concern & Context:
   {framing}

4. Specific Information Requested:
   a) Please provide certified copies of the original contract agreement, tender specifications, and work orders issued to the contractor for all budget cycles listed above.
   b) Please provide the detailed bill of quantities (BOQ) and the running bills submitted by the contractor and approved for payment.
   c) Please provide certified copies of the material testing reports (including bitumen density and core compression tests) submitted during the project execution.
   d) Please provide the copy of the quality assurance and inspection reports signed by the supervising engineer/authority prior to the release of funds.
   e) Please state the warranty/defect liability period specified in the contract and the action taken, if any, against the contractor for the recurring defects observed on this road.

I state that the information sought does not fall within the restrictions contained in Section 8 and 9 of the RTI Act and to the best of my knowledge it pertains to your office. The requisite application fee of Rs. 10/- has been paid.

Thanking you.

Date: {current_date}
Place: {road.district or road.region or "District"}, {road.state or "Punjab"}

Sincerely,
[Name of Applicant]
[Address & Contact Details]"""

    return {"letter": letter}

