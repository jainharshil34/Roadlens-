from fastapi import APIRouter, Depends, Request, Response, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.session import get_db
from app.models.models import Road
from app.schemas.schemas import ComplaintCreate
from app.services.complaint_service import submit_complaint

router = APIRouter(prefix="/whatsapp", tags=["WhatsApp Integration"])

@router.get("/webhook")
async def verify_webhook(challenge: str = Query(None)):
    """Twilio WhatsApp sandbox webhook verification challenge."""
    return Response(content=challenge, media_type="text/plain")

@router.post("/webhook")
async def whatsapp_webhook(request: Request, db: AsyncSession = Depends(get_db)):
    """
    Twilio WhatsApp Webhook POST handler.
    Parses form-encoded Twilio message body and locks in the civil report.
    """
    form_data = await request.form()
    
    body = form_data.get("Body", "").strip()
    sender = form_data.get("From", "")
    media_url = form_data.get("MediaUrl0")
    latitude = form_data.get("Latitude")
    longitude = form_data.get("Longitude")
    
    # 1. Resolve road mapping by scanning keywords in the body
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
        latitude=float(latitude) if latitude else 30.901,
        longitude=float(longitude) if longitude else 75.857,
        road_id=road_id
    )
    
    # 3. File the complaint via complaint service (triggers AI routing)
    complaint = await submit_complaint(db, complaint_data, user_id=None)
    
    # 4. Formulate TwiML XML
    twiml_reply = f"""<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Message>✅ RoadLens received your report!
Reference: {complaint.reference_number}
Routed to: {complaint.routed_to_name or 'Executive Engineer'}, {complaint.routed_to_department or 'Public Works Department'}
Track at: roadlens.app/track/{complaint.reference_number}
  </Message>
</Response>"""

    return Response(content=twiml_reply, media_type="application/xml")
