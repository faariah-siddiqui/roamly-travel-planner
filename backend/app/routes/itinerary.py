
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import List, Optional

from app.schemas import (
    ItineraryRequest,
    ItineraryResponse,
    RefinementRequest
)
from app.services.ai_service import (
    generate_itinerary,
    generate_packing_checklist,
    recommend_destinations,
    refine_itinerary
)

router = APIRouter(
    prefix="/itinerary",
    tags=["Travel Itinerary"]
)


class PackingRequest(BaseModel):
    destination: str = Field(..., min_length=1)
    country: str = Field(..., min_length=1)
    days: int = Field(..., ge=1, le=365)
    season: str = Field(..., min_length=1)


class DestinationRecommendationRequest(BaseModel):
    days: int = Field(..., ge=1, le=30)
    travelers: int = Field(..., ge=1, le=20)
    budget: str = Field(..., min_length=1)
    interests: List[str] = Field(..., min_length=1)
    max_budget: Optional[float] = Field(default=None, gt=0)
    notes: str = Field(default="", max_length=1000)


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


@router.post("/packing-checklist")
def create_packing_checklist(request: PackingRequest):
    try:
        result = generate_packing_checklist(
            destination=request.destination,
            country=request.country,
            days=request.days,
            season=request.season
        )
        return result

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


@router.post("/recommend-destinations")
def create_destination_recommendations(
    request: DestinationRecommendationRequest
):
    try:
        result = recommend_destinations(
            days=request.days,
            travelers=request.travelers,
            budget=request.budget,
            interests=request.interests,
            max_budget=request.max_budget,
            notes=request.notes
        )
        return result

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
    
@router.post("/refine", response_model=ItineraryResponse)
def update_itinerary(request: RefinementRequest):
    try:
        result = refine_itinerary(request)
        return result

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
