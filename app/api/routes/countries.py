from fastapi import APIRouter
from app.core.country_config import COUNTRY_CONFIGS

router = APIRouter(prefix="/countries", tags=["Country Config"])

@router.get("")
async def list_countries():
    """
    Returns list of supported country configurations.
    Used by frontend country switchers for global localization.
    """
    return [
        {
            "code": code,
            "name": config.country_name,
            "road_types": list(config.road_types.keys()),
            "currency_symbol": config.currency_symbol,
        }
        for code, config in COUNTRY_CONFIGS.items()
    ]
