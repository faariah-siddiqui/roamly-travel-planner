
import os
import json
from dotenv import load_dotenv
from google import genai
from app.schemas import ItineraryRequest

load_dotenv()

def generate_itinerary(request: ItineraryRequest):

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise ValueError("GEMINI_API_KEY is missing. Please configure your .env file.")

    client = genai.Client(api_key=api_key)

    prompt = f"""
    You are an expert travel planner.

    Create a personalized travel itinerary using these preferences:

    Destination: {request.destination}
    Country: {request.country}
    Duration: {request.days} days
    Travelers: {request.travelers}
    Budget: {request.budget}
    Interests: {request.interests}
    Special requirements: {request.notes}

    Requirements:
    1. Create one plan for each day.
    2. Suggest realistic activities in a relaxed order.
    3. Include local food suggestions.
    4. Consider the traveler's budget.
    5. Include practical safety and travel tips.
    6. Do not invent exact opening hours or live prices.
    7. Return ONLY valid JSON in this format:

    {{
        "destination": "Destination name",
        "overview": "Short trip overview",
        "total_estimated_budget": "Estimated budget",
        "travel_tips": ["Tip 1", "Tip 2"],
        "itinerary": [
            {{
                "day": 1,
                "title": "Day title",
                "activities": ["Activity 1", "Activity 2"],
                "food_suggestions": ["Food 1", "Food 2"],
                "estimated_cost": "Estimated cost"
            }}
        ]
    }}
    """

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt
    )

    text = response.text.strip()
    text = text.replace("```json", "").replace("```", "").strip()

    return json.loads(text)
