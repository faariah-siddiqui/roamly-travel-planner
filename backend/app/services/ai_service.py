
import os
import json
import time
import re
from dotenv import load_dotenv
from google import genai
from app.schemas import ItineraryRequest, RefinementRequest

load_dotenv()


# Country-to-currency mapping
CURRENCY_MAP = {
    "india": ("INR", "₹"),
    "indonesia": ("IDR", "Rp"),
    "bali": ("IDR", "Rp"),
    "france": ("EUR", "€"),
    "germany": ("EUR", "€"),
    "italy": ("EUR", "€"),
    "spain": ("EUR", "€"),
    "netherlands": ("EUR", "€"),
    "portugal": ("EUR", "€"),
    "greece": ("EUR", "€"),
    "ireland": ("EUR", "€"),
    "belgium": ("EUR", "€"),
    "austria": ("EUR", "€"),
    "finland": ("EUR", "€"),
    "usa": ("USD", "$"),
    "united states": ("USD", "$"),
    "united states of america": ("USD", "$"),
    "uk": ("GBP", "£"),
    "united kingdom": ("GBP", "£"),
    "england": ("GBP", "£"),
    "japan": ("JPY", "¥"),
    "china": ("CNY", "¥"),
    "south korea": ("KRW", "₩"),
    "thailand": ("THB", "฿"),
    "uae": ("AED", "د.إ"),
    "united arab emirates": ("AED", "د.إ"),
    "dubai": ("AED", "د.إ"),
    "malaysia": ("MYR", "RM"),
    "singapore": ("SGD", "S$"),
    "switzerland": ("CHF", "CHF"),
    "australia": ("AUD", "A$"),
    "new zealand": ("NZD", "NZ$"),
    "canada": ("CAD", "C$"),
    "sri lanka": ("LKR", "Rs"),
    "nepal": ("NPR", "Rs"),
    "bangladesh": ("BDT", "৳"),
    "pakistan": ("PKR", "Rs"),
    "maldives": ("MVR", "Rf"),
    "vietnam": ("VND", "₫"),
    "philippines": ("PHP", "₱"),
    "turkey": ("TRY", "₺"),
    "türkiye": ("TRY", "₺"),
    "egypt": ("EGP", "E£"),
    "south africa": ("ZAR", "R"),
    "brazil": ("BRL", "R$"),
    "mexico": ("MXN", "MX$"),
    "saudi arabia": ("SAR", "﷼"),
    "qatar": ("QAR", "QR"),
    "oman": ("OMR", "OMR"),
    "kuwait": ("KWD", "KD"),
    "bahrain": ("BHD", "BD"),
    "russia": ("RUB", "₽"),
    "sweden": ("SEK", "kr"),
    "norway": ("NOK", "kr"),
    "denmark": ("DKK", "kr"),
    "poland": ("PLN", "zł"),
    "czech republic": ("CZK", "Kč"),
    "czechia": ("CZK", "Kč"),
    "hungary": ("HUF", "Ft"),
    "croatia": ("EUR", "€"),
}


def get_currency(country):
    country_key = country.strip().lower()

    return CURRENCY_MAP.get(country_key)


def normalize_currency_text(value, currency_code):
    if not isinstance(value, str):
        return value

    # Replace common local currency symbols with the selected
    # destination currency code for consistent presentation.
    replacements = {
        "₹": "INR ",
        "Rp": "IDR ",
        "€": "EUR ",
        "£": "GBP ",
        "₩": "KRW ",
        "฿": "THB ",
        "₫": "VND ",
        "₱": "PHP ",
        "₺": "TRY ",
        "₽": "RUB ",
        "¥": f"{currency_code} ",
    }

    for symbol, code in replacements.items():
        value = value.replace(symbol, code)

    # Ensure Indonesian Rupiah is displayed as IDR.
    value = re.sub(r"\bRp\s*", "IDR ", value)

    return value


def generate_itinerary(request: ItineraryRequest):

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise ValueError(
            "GEMINI_API_KEY is missing. Please configure your .env file."
        )

    client = genai.Client(api_key=api_key)

    # Get the currency for the selected country.
    currency = get_currency(request.country)

    if currency:
        currency_code, currency_symbol = currency
        currency_instruction = (
            f"The destination currency is {currency_code}. "
            f"Its symbol is {currency_symbol}. "
            "Use this currency throughout the entire response."
        )
    else:
        currency_code = None
        currency_symbol = None
        currency_instruction = (
            "Identify the official currency of the selected country. "
            "Use its correct three-letter ISO currency code and symbol "
            "consistently throughout the response."
        )

    if request.max_budget is not None:
        personal_budget = (
            f"The user's maximum spending limit is "
            f"{request.max_budget} in the destination's local currency. "
            "Try to keep the estimated total within this limit. "
            "If unrealistic, explain why and suggest cheaper alternatives."
        )
    else:
        personal_budget = (
            "No specific spending limit was provided. "
            "Use the selected budget preference."
        )

    prompt = f"""
    You are an expert international travel planner and budget advisor.

    TRIP DETAILS:

    Destination: {request.destination}
    Country: {request.country}
    Duration: {request.days} days
    Travelers: {request.travelers}
    Budget preference: {request.budget}
    Maximum budget: {personal_budget}
    Interests: {request.interests}
    Travel pace: {request.travel_pace}
    Travel style: {request.travel_style}
    Special requirements: {request.notes}

    CURRENCY REQUIREMENTS:

    {currency_instruction}

    1. Never use INR unless the destination is in India.
    2. Use the destination's local currency for every cost.
    3. Use the three-letter currency code in all formatted prices.
       Examples: IDR 800,000, EUR 500, USD 1,200.
    4. Do not mix currency codes and symbols.
    5. Do not use Rp, ₹, €, or $ in formatted price strings.
    6. The budget breakdown must contain numeric amounts only.
    7. The currency_code and currency_symbol fields must be correct.
    8. All prices must use the same destination currency.

    BUDGET REQUIREMENTS:

    1. Estimate costs for the entire trip and all travelers.
    2. Separate costs into accommodation, food, transportation,
       activities and miscellaneous expenses.
    3. The total must equal the sum of all five categories.
    4. All category amounts and total must be numeric.
    5. Consider the user's maximum budget when provided.
    6. Clearly label costs as approximate estimates, not live prices.
    7. Provide practical cost-saving suggestions.

        ITINERARY REQUIREMENTS:

    1. Create exactly one plan for each day.
    2. Suggest realistic activities in a logical geographical order.
    3. Group nearby attractions together to reduce unnecessary travel.
    4. Consider activity duration, approximate travel time and rest breaks.
    5. Do not create unrealistic or overcrowded schedules.

    TRAVEL PACE:

    - Relaxed: Include fewer activities, generous breaks and free time.
    - Balanced: Include a comfortable mix of sightseeing and relaxation.
    - Packed: Include more activities while keeping the schedule realistic.

    TRAVEL STYLE:

    - Leisure & relaxation: Prioritize peaceful experiences and relaxation.
    - Adventure & exploration: Prioritize outdoor activities and exploration.
    - Cultural immersion: Prioritize heritage, traditions and local experiences.
    - Luxury & comfort: Prioritize premium experiences and convenience.
    - Budget exploration: Prioritize affordable attractions and local experiences.

    6. Include local food suggestions.
    7. Consider the traveler's budget and interests.
    8. Include practical safety and travel tips.
    9. Do not invent exact opening hours or live prices.
    10. Use the same currency code for daily estimated costs.

    Return ONLY valid JSON in this format:

    {{
        "destination": "Destination name",
        "overview": "Short trip overview",
        "total_estimated_budget": "IDR 2,450,000",

        "budget_breakdown": {{
            "currency_code": "{currency_code or 'ISO_CODE'}",
            "currency_symbol": "{currency_symbol or 'CURRENCY_SYMBOL'}",
            "accommodation": 0,
            "food": 0,
            "transportation": 0,
            "activities": 0,
            "miscellaneous": 0,
            "total": 0,
            "estimate_note": "Approximate estimate for entire trip and all travelers"
        }},

        "cost_saving_suggestions": [
            "Suggestion 1",
            "Suggestion 2",
            "Suggestion 3"
        ],

        "travel_tips": [
            "Tip 1",
            "Tip 2"
        ],

        "itinerary": [
            {{
                "day": 1,
                "title": "Day title",
                "activities": ["Activity 1", "Activity 2"],
                "food_suggestions": ["Food 1", "Food 2"],
                "estimated_cost": "IDR 1,250,000"
            }}
        ]
    }}

    Make sure the JSON is valid.
    Do not include markdown outside the JSON.
    """

    for attempt in range(3):
        try:
            response = client.models.generate_content(
                model="gemini-3.5-flash-lite",
                contents=prompt
            )
            break

        except Exception as e:
            if "503" in str(e) and attempt < 2:
                time.sleep(5)
            else:
                raise

    if not response.text:
        raise ValueError("Gemini returned an empty response.")

    response_text = response.text.strip()
    response_text = response_text.replace(
        "```json", ""
    ).replace("```", "").strip()

    try:
        result = json.loads(response_text)
    except json.JSONDecodeError as e:
        raise ValueError(
            "Gemini returned invalid JSON. Please try again."
        ) from e

    # Enforce the known destination currency even if Gemini
    # accidentally returns a different one.
    if currency:
        result["budget_breakdown"]["currency_code"] = currency_code
        result["budget_breakdown"]["currency_symbol"] = currency_symbol

    # Normalize formatted prices throughout the response.
    result["total_estimated_budget"] = normalize_currency_text(
        result.get("total_estimated_budget", ""),
        result["budget_breakdown"]["currency_code"]
    )

    for day in result.get("itinerary", []):
        day["estimated_cost"] = normalize_currency_text(
            day.get("estimated_cost", ""),
            result["budget_breakdown"]["currency_code"]
        )

    return result


def refine_itinerary(request: RefinementRequest):

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise ValueError(
            "GEMINI_API_KEY is missing. Please configure your .env file."
        )

    client = genai.Client(api_key=api_key)

    currency = get_currency(request.country)

    if currency:
        currency_code, currency_symbol = currency
    else:
        currency_code = request.itinerary.get(
            "budget_breakdown", {}
        ).get("currency_code", "ISO_CODE")

        currency_symbol = request.itinerary.get(
            "budget_breakdown", {}
        ).get("currency_symbol", "")

    prompt = f"""
    You are an expert travel itinerary refinement assistant.

    Your task is to improve an EXISTING travel itinerary according
    to the traveler's new instructions.

    TRIP DETAILS:

    Destination: {request.destination}
    Country: {request.country}
    Duration: {request.days} days
    Travelers: {request.travelers}
    Budget preference: {request.budget}
    Travel pace: {request.travel_pace}
    Travel style: {request.travel_style}
    Interests: {request.interests}
    Additional preferences: {request.notes}

    CURRENT ITINERARY:

    {json.dumps(request.itinerary, ensure_ascii=False)}

    TRAVELER'S REFINEMENT INSTRUCTIONS:

    {request.refinement_instructions}

    REFINEMENT RULES:

    1. Modify the existing itinerary rather than creating an unrelated trip.
    2. Follow the traveler's instructions carefully.
    3. Preserve the destination, duration and number of travelers.
    4. Keep the original structure and all required response fields.
    5. Preserve activities that do not need to change.
    6. Arrange activities in a sensible geographical and time-based order.
    7. Consider realistic activity durations, travel time and rest breaks.
    8. Relaxed pace means fewer activities and more free time.
    9. Balanced pace means a comfortable mix of activities and breaks.
    10. Packed pace means more activities without unrealistic scheduling.
    11. Follow the selected travel style.
    12. Keep food suggestions relevant to the destination and budget.
    13. Do not invent live opening hours, exact travel times or live prices.
    14. Use approximate cost estimates only.

    BUDGET RULES:

    1. Keep the original budget breakdown unchanged if the requested
       modifications do not materially affect estimated trip expenses.
    2. If changes affect accommodation, food, transportation,
       activities or miscellaneous expenses, recalculate the affected
       categories and the total.
    3. The total must equal the sum of all five budget categories.
    4. Keep all costs in {currency_code}.
    5. Never mix currencies.
    6. The total estimated budget and daily estimated costs must
       use the same destination currency.
    7. Clearly label estimates as approximate.

    Return ONLY valid JSON in this exact structure:

    {{
        "costs_changed": false,
        "result": {{
            "destination": "{request.destination}",
            "overview": "Updated trip overview",
            "total_estimated_budget": "INR 25000",
            "budget_breakdown": {{
                "currency_code": "{currency_code}",
                "currency_symbol": "{currency_symbol}",
                "accommodation": 0,
                "food": 0,
                "transportation": 0,
                "activities": 0,
                "miscellaneous": 0,
                "total": 0,
                "estimate_note": "Approximate estimate for the entire trip and all travelers"
            }},
            "cost_saving_suggestions": [],
            "travel_tips": [],
            "itinerary": [
                {{
                    "day": 1,
                    "title": "Day title",
                    "activities": [],
                    "food_suggestions": [],
                    "estimated_cost": "INR 5000"
                }}
            ]
        }}
    }}

    Set costs_changed to true only if the estimated trip expenses
    materially change.

    Ensure the itinerary contains exactly {request.days} days.
    Return valid JSON only. Do not include markdown.
    """

    for attempt in range(3):
        try:
            response = client.models.generate_content(
                model="gemini-3.5-flash-lite",
                contents=prompt
            )
            break

        except Exception as e:
            if "503" in str(e) and attempt < 2:
                time.sleep(5)
            else:
                raise

    if not response.text:
        raise ValueError("Gemini returned an empty refinement response.")

    response_text = response.text.strip()
    response_text = response_text.replace(
        "```json", ""
    ).replace("```", "").strip()

    try:
        refinement = json.loads(response_text)
    except json.JSONDecodeError as e:
        raise ValueError(
            "Gemini returned invalid refinement JSON."
        ) from e

    result = refinement.get("result")

    if not isinstance(result, dict):
        raise ValueError("Gemini returned an invalid refined itinerary.")

    if not isinstance(result.get("itinerary"), list):
        raise ValueError("Refined itinerary has an invalid day structure.")

    if len(result["itinerary"]) != request.days:
        raise ValueError(
            "Refined itinerary does not contain the requested number of days."
        )

    if not refinement.get("costs_changed", False):
        result["budget_breakdown"] = request.itinerary.get(
            "budget_breakdown", result.get("budget_breakdown", {})
        )
        result["total_estimated_budget"] = request.itinerary.get(
            "total_estimated_budget",
            result.get("total_estimated_budget", "")
        )

    if currency:
        result["budget_breakdown"]["currency_code"] = currency_code
        result["budget_breakdown"]["currency_symbol"] = currency_symbol

    result["total_estimated_budget"] = normalize_currency_text(
        result.get("total_estimated_budget", ""),
        result["budget_breakdown"]["currency_code"]
    )

    for day in result.get("itinerary", []):
        day["estimated_cost"] = normalize_currency_text(
            day.get("estimated_cost", ""),
            result["budget_breakdown"]["currency_code"]
        )

    return result


def generate_packing_checklist(destination, country, days, season):

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise ValueError(
            "GEMINI_API_KEY is missing. Please configure your .env file."
        )

    client = genai.Client(api_key=api_key)

    prompt = f"""
    You are an intelligent and practical international travel packing assistant.

    Create a realistic, personalized packing checklist.

    TRIP DETAILS:
    Destination: {destination}
    Country: {country}
    Duration: {days} days
    Season preference: {season}

    IMPORTANT QUANTITY RULES:

    1. The checklist must match the exact trip duration of {days} days.
    2. Do not recommend excessive quantities.
    3. For a {days}-day trip, normally suggest:
       - Daily outfits: {days} sets.
       - Undergarments: {days} pairs, plus at most 1 spare.
       - Socks: appropriate to the number of days and activities.
       - Trousers or jeans: 1 pair for every 2-3 days.
       - Sleepwear: 1-2 sets depending on duration.
       - Towels: only if necessary.
    4. Avoid recommending multiple heavy jackets or sweaters
       unless the destination and season genuinely require them.
    5. Toiletries should generally be travel-sized.
    6. Medicines should be listed as personal requirements,
       not prescribed dosages.
    7. Do not suggest unnecessary duplicates.
    8. Reusable items such as chargers, passports and water bottles
       should generally have a quantity of 1.
    9. Use practical quantities rather than automatically increasing
       every quantity with trip duration.
    10. Explain when an item is optional or depends on personal needs.

    DESTINATION AND SEASON RULES:

    1. Consider the destination's typical climate and travel environment.
    2. For cold destinations, include appropriate thermal wear,
       warm clothing and suitable footwear.
    3. For rainy conditions, consider rain protection.
    4. For warm destinations, prioritize breathable clothing,
       sun protection and hydration.
    5. Do not claim to know live weather conditions.
    6. Do not assume the traveler is participating in activities
       they have not mentioned.

    CHECKLIST CATEGORIES:

    1. Travel Essentials
    2. Clothing
    3. Toiletries
    4. Health and Safety
    5. Electronics
    6. Other Essentials

    ITEM REQUIREMENTS:

    Every item must contain:
    - name: Short item name.
    - quantity: Realistic quantity.
    - reason: One short practical explanation.

    Keep the checklist useful and concise.
    Aim for approximately 20-30 relevant items,
    depending on destination and trip duration.
    Do not add filler items just to reach this number.

    Return ONLY valid JSON in this exact structure:

    {{
        "destination": "{destination}",
        "duration": {days},
        "season": "{season}",
        "categories": [
            {{
                "name": "Travel Essentials",
                "items": [
                    {{
                        "name": "Government ID proof",
                        "quantity": "1",
                        "reason": "Required for identification and verification."
                    }}
                ]
            }},
            {{
                "name": "Clothing",
                "items": []
            }},
            {{
                "name": "Toiletries",
                "items": []
            }},
            {{
                "name": "Health and Safety",
                "items": []
            }},
            {{
                "name": "Electronics",
                "items": []
            }},
            {{
                "name": "Other Essentials",
                "items": []
            }}
        ]
    }}

    Ensure every category contains an items array.
    Return valid JSON only.
    Do not include markdown or explanations outside the JSON.
    """

    for attempt in range(3):
        try:
            response = client.models.generate_content(
                model="gemini-3.5-flash-lite",
                contents=prompt
            )
            break

        except Exception as e:
            if "503" in str(e) and attempt < 2:
                time.sleep(5)
            else:
                raise

    if not response.text:
        raise ValueError("Gemini returned an empty packing checklist.")

    response_text = response.text.strip()
    response_text = response_text.replace(
        "```json", ""
    ).replace("```", "").strip()

    try:
        result = json.loads(response_text)
    except json.JSONDecodeError as e:
        raise ValueError(
            "Gemini returned invalid packing checklist JSON."
        ) from e

    if not isinstance(result.get("categories"), list):
        raise ValueError("Gemini returned an invalid checklist structure.")

    return result


def recommend_destinations(
    days,
    travelers,
    budget,
    interests,
    max_budget=None,
    notes=""
):
    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise ValueError(
            "GEMINI_API_KEY is missing. Please configure your .env file."
        )

    client = genai.Client(api_key=api_key)

    budget_instruction = (
        f"The user's maximum total budget is {max_budget}. "
        "Keep recommendations within this limit where realistic."
        if max_budget is not None
        else "Use the selected budget preference to estimate costs."
    )

    prompt = f"""
    You are an expert international travel destination advisor.

    Recommend exactly 5 destinations based on these preferences:

    TRAVEL PREFERENCES:
    Duration: {days} days
    Travelers: {travelers}
    Budget preference: {budget}
    Maximum budget: {budget_instruction}
    Interests: {interests}
    Special requirements: {notes}

    RECOMMENDATION RULES:

    1. Suggest five distinct destinations.
    2. Consider both domestic and international destinations.
    3. Match destinations closely to the user's interests.
    4. Consider affordability for the selected budget.
    5. Estimate the total trip budget for all travelers.
    6. Use the destination's local currency and its ISO currency code.
    7. Explain why each destination suits the user's preferences.
    8. Suggest 3-4 relevant activities for each destination.
    9. Suggest a realistic trip duration.
    10. Provide approximate estimates, not live prices.
    11. Do not invent live availability, opening hours or weather.
    12. Avoid recommending five destinations that are too similar.

    Return ONLY valid JSON in this structure:

    {{
        "recommendations": [
            {{
                "destination": "Destination name",
                "country": "Country name",
                "description": "Short description",
                "match_reason": "Why this destination matches the user's preferences",
                "estimated_budget": "INR 45000",
                "currency_code": "INR",
                "suggested_duration": 5,
                "activities": [
                    "Activity 1",
                    "Activity 2",
                    "Activity 3"
                ]
            }}
        ]
    }}

    Return exactly five recommendations.
    Do not include markdown outside the JSON.
    """

    for attempt in range(3):
        try:
            response = client.models.generate_content(
                model="gemini-3.5-flash-lite",
                contents=prompt
            )
            break

        except Exception as e:
            if "503" in str(e) and attempt < 2:
                time.sleep(5)
            else:
                raise

    if not response.text:
        raise ValueError(
            "Gemini returned an empty destination recommendation response."
        )

    response_text = response.text.strip()
    response_text = response_text.replace(
        "```json", ""
    ).replace("```", "").strip()

    try:
        result = json.loads(response_text)
    except json.JSONDecodeError as e:
        raise ValueError(
            "Gemini returned invalid destination recommendation JSON."
        ) from e

    recommendations = result.get("recommendations")

    if not isinstance(recommendations, list) or len(recommendations) != 5:
        raise ValueError(
            "Gemini returned an invalid destination recommendation list."
        )

    return result
