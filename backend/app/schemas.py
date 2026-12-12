
from pydantic import BaseModel, Field
from typing import List, Optional, Literal


class ItineraryRequest(BaseModel):
    destination: str
    country: str = "India"
    days: int = Field(default=2, ge=1, le=14)
    travelers: int = Field(default=1, ge=1)
    budget: str = "Modest"
    max_budget: Optional[float] = Field(default=None, gt=0)
    interests: List[str] = Field(default_factory=list)
    notes: str = ""

    travel_pace: Literal["Relaxed", "Balanced", "Packed"] = "Balanced"

    travel_style: Literal[
        "Leisure & relaxation",
        "Adventure & exploration",
        "Cultural immersion",
        "Luxury & comfort",
        "Budget exploration"
    ] = "Leisure & relaxation"


class RefinementRequest(BaseModel):
    itinerary: dict
    destination: str = Field(..., min_length=1)
    country: str = Field(..., min_length=1)
    days: int = Field(..., ge=1, le=14)
    travelers: int = Field(..., ge=1)
    budget: str = Field(..., min_length=1)
    travel_pace: Literal["Relaxed", "Balanced", "Packed"] = "Balanced"
    travel_style: Literal[
        "Leisure & relaxation",
        "Adventure & exploration",
        "Cultural immersion",
        "Luxury & comfort",
        "Budget exploration"
    ] = "Leisure & relaxation"
    interests: List[str] = Field(default_factory=list)
    notes: str = ""
    refinement_instructions: str = Field(..., min_length=3, max_length=1000)


class BudgetBreakdown(BaseModel):
    currency_code: str
    currency_symbol: str

    accommodation: float
    food: float
    transportation: float
    activities: float
    miscellaneous: float

    total: float
    estimate_note: str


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
    budget_breakdown: BudgetBreakdown
    cost_saving_suggestions: List[str] = Field(default_factory=list)
    travel_tips: List[str]
    itinerary: List[DayPlan]
