
from pydantic import BaseModel, Field
from typing import List


class ItineraryRequest(BaseModel):
    destination: str
    country: str = "India"
    days: int = Field(default=2, ge=1, le=14)
    travelers: int = Field(default=1, ge=1)
    budget: str = "Modest"
    interests: List[str] = []
    notes: str = ""


class DayPlan(BaseModel):
    day: int
    title: str
    activities: List[str]
    food_suggestions: List[str]
    estimated_cost: str


class ItineraryResponse(BaseModel):
    destination: str
    overview: str
    total_estimated_budget: str
    travel_tips: List[str]
    itinerary: List[DayPlan]
