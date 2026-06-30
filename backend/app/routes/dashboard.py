from fastapi import APIRouter, Depends
from app.database import db
from app.security import get_current_user_id

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])

@router.get("/stats")
async def get_stats(user_id: str = Depends(get_current_user_id)):
    stats = await db.get_dashboard_stats(user_id)
    return stats
