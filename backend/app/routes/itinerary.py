
from fastapi import APIRouter, HTTPException
from app.schemas import ItineraryRequest, ItineraryResponse
from app.services.ai_service import generate_itinerary

router = APIRouter(
    prefix="/itinerary",
    tags=["Travel Itinerary"]
)


@router.post("/generate", response_model=ItineraryResponse)
def create_itinerary(request: ItineraryRequest):
    try:
        result = generate_itinerary(request)
        return result
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
