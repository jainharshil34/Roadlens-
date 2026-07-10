from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from app.db.session import get_db
from app.models.models import Road
from app.schemas.schemas import ComplaintCreate
from app.services.complaint_service import submit_complaint

router = APIRouter(prefix="/whatsapp", tags=["WhatsApp Integration Simulator"])

class WhatsAppDemoRequest(BaseModel):
    message: str
    phone: str

@router.post("/demo")
async def whatsapp_demo(data: WhatsAppDemoRequest, db: AsyncSession = Depends(get_db)):
    """
    WhatsApp Simulator Endpoint.
    Matches roads by keyword, triggers AI routing, saves to DB,
    and returns simulated TwiML replies for easy hackathon visualization.
    """
    body = data.message.strip()
    
    # 1. Resolve road mapping
    road_id = None
    roads_res = await db.execute(select(Road))
    all_roads = roads_res.scalars().all()
    for r in all_roads:
        if r.name.lower() in body.lower():
            road_id = r.id
            break
            
    # 2. lock in complaint creation parameters
    complaint_data = ComplaintCreate(
        raw_description=body,
        latitude=30.901,
        longitude=75.857,
        road_id=road_id
    )
    
    # 3. Submit
    complaint = await submit_complaint(db, complaint_data, user_id=None)
    
    # 4. Formulate simulated reply string
    routed_name = complaint.routed_to_name or "Executive Engineer"
    routed_dept = complaint.routed_to_department or "Public Works Department"
    mock_reply = (
        f"✅ RoadLens received your report!\n"
        f"Reference: {complaint.reference_number}\n"
        f"Routed to: {routed_name}, {routed_dept}\n"
        f"Track at: roadlens.app/track/{complaint.reference_number}"
    )
    
    return {
        "status": "success",
        "reference_number": complaint.reference_number,
        "routed_to_name": routed_name,
        "routed_to_department": routed_dept,
        "category": complaint.category.value if complaint.category else "OTHER",
        "severity": complaint.severity.value if complaint.severity else "FAIR",
        "ai_summary": complaint.ai_summary,
        "ai_routing_reason": complaint.ai_routing_reason,
        "mock_reply": mock_reply
    }
