from fastapi import APIRouter

from app.api.routes import (
    auth,
    roads,
    intelligence,
    contractors,
    complaints,
    budgets,
    dashboard,
    repairs,
    documents,
    countries,
    whatsapp,
    whatsapp_demo,
)

api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth.router)
api_router.include_router(roads.router)
api_router.include_router(intelligence.router)
api_router.include_router(contractors.router)
api_router.include_router(complaints.router)
api_router.include_router(budgets.router)
api_router.include_router(dashboard.router)
api_router.include_router(repairs.router)
api_router.include_router(documents.router)
api_router.include_router(countries.router)
api_router.include_router(whatsapp.router)
api_router.include_router(whatsapp_demo.router)
