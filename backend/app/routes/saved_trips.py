
import secrets
from fastapi import APIRouter, HTTPException, Header
from pydantic import BaseModel
from typing import Optional, Any
from app.database import get_client, get_service_client

router = APIRouter(
    prefix="/saved-trips",
    tags=["Saved Trips"]
)


class SavedTripRequest(BaseModel):
    destination: str
    trip_details: dict[str, Any]


def get_user_client(token: str):
    try:
        client = get_client()
        user_response = client.auth.get_user(token)

        if not user_response.user:
            raise HTTPException(
                status_code=401,
                detail="Invalid or expired login session"
            )

        client.postgrest.auth(token)

        return client, user_response.user.id

    except HTTPException:
        raise

    except Exception as e:
        print("Saved trips authentication error:", str(e))
        raise HTTPException(
            status_code=401,
            detail="Authentication failed"
        )


# SAVE A TRIP
@router.post("/save")
def save_trip(
    request: SavedTripRequest,
    authorization: Optional[str] = Header(None)
):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Please log in first")

    token = authorization.split(" ", 1)[1]
    client, user_id = get_user_client(token)

    try:
        result = client.table("travel_itineraries").insert({
            "user_id": user_id,
            "destination": request.destination,
            "trip_details": request.trip_details
        }).execute()

        return {
            "message": "Trip saved successfully!",
            "trip": result.data[0] if result.data else None
        }

    except Exception as e:
        print("Save trip error:", str(e))
        raise HTTPException(status_code=500, detail=str(e))


# GET ALL SAVED TRIPS
@router.get("/")
def get_saved_trips(
    authorization: Optional[str] = Header(None)
):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Please log in first")

    token = authorization.split(" ", 1)[1]
    client, user_id = get_user_client(token)

    try:
        result = (
            client.table("travel_itineraries")
            .select("*")
            .eq("user_id", user_id)
            .order("created_at", desc=True)
            .execute()
        )

        return {"trips": result.data}

    except Exception as e:
        print("Get saved trips error:", str(e))
        raise HTTPException(status_code=500, detail=str(e))


# GENERATE OR RETRIEVE A SHARE LINK
@router.post("/{trip_id}/share")
def create_share_link(
    trip_id: str,
    authorization: Optional[str] = Header(None)
):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Please log in first")

    token = authorization.split(" ", 1)[1]
    client, user_id = get_user_client(token)

    try:
        existing = (
            client.table("travel_itineraries")
            .select("share_token")
            .eq("id", trip_id)
            .eq("user_id", user_id)
            .execute()
        )

        if not existing.data:
            raise HTTPException(status_code=404, detail="Trip not found")

        share_token = existing.data[0].get("share_token")

        if not share_token:
            share_token = secrets.token_urlsafe(32)

            client.table("travel_itineraries").update({
                "share_token": share_token
            }).eq("id", trip_id).eq("user_id", user_id).execute()

        return {
            "message": "Share link created successfully!",
            "share_url": f"http://localhost:5173/shared/{share_token}"
        }

    except HTTPException:
        raise

    except Exception as e:
        print("Create share link error:", str(e))
        raise HTTPException(status_code=500, detail="Could not create share link")


# PUBLICLY VIEW A SHARED TRIP
@router.get("/shared/{share_token}")
def get_shared_trip(share_token: str):
    try:
        client = get_service_client()

        result = (
            client.table("travel_itineraries")
            .select("destination, trip_details, created_at")
            .eq("share_token", share_token)
            .limit(1)
            .execute()
        )

        if not result.data:
            raise HTTPException(
                status_code=404,
                detail="This shared trip link is invalid or no longer available"
            )

        return {"trip": result.data[0]}

    except HTTPException:
        raise

    except Exception as e:
        print("Get shared trip error:", str(e))
        raise HTTPException(status_code=500, detail=str(e))


# GET ONE PRIVATE TRIP
@router.get("/{trip_id}")
def get_trip_by_id(
    trip_id: str,
    authorization: Optional[str] = Header(None)
):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Please log in first")

    token = authorization.split(" ", 1)[1]
    client, user_id = get_user_client(token)

    try:
        result = (
            client.table("travel_itineraries")
            .select("*")
            .eq("id", trip_id)
            .eq("user_id", user_id)
            .execute()
        )

        if not result.data:
            raise HTTPException(status_code=404, detail="Trip not found")

        return {"trip": result.data[0]}

    except HTTPException:
        raise

    except Exception as e:
        print("Get trip by ID error:", str(e))
        raise HTTPException(status_code=500, detail="Could not retrieve shared trip")


# UPDATE A TRIP
@router.put("/{trip_id}")
def update_trip(
    trip_id: str,
    request: SavedTripRequest,
    authorization: Optional[str] = Header(None)
):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Please log in first")

    token = authorization.split(" ", 1)[1]
    client, user_id = get_user_client(token)

    try:
        result = (
            client.table("travel_itineraries")
            .update({
                "destination": request.destination,
                "trip_details": request.trip_details
            })
            .eq("id", trip_id)
            .eq("user_id", user_id)
            .execute()
        )

        if not result.data:
            raise HTTPException(status_code=404, detail="Trip not found")

        return {
            "message": "Trip updated successfully!",
            "trip": result.data[0]
        }

    except HTTPException:
        raise

    except Exception as e:
        print("Update trip error:", str(e))
        raise HTTPException(status_code=500, detail=str(e))


# DELETE A TRIP
@router.delete("/{trip_id}")
def delete_trip(
    trip_id: str,
    authorization: Optional[str] = Header(None)
):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Please log in first")

    token = authorization.split(" ", 1)[1]
    client, user_id = get_user_client(token)

    try:
        result = (
            client.table("travel_itineraries")
            .delete()
            .eq("id", trip_id)
            .eq("user_id", user_id)
            .execute()
        )

        if not result.data:
            raise HTTPException(status_code=404, detail="Trip not found")

        return {"message": "Trip deleted successfully!"}

    except HTTPException:
        raise

    except Exception as e:
        print("Delete trip error:", str(e))
        raise HTTPException(status_code=500, detail=str(e))
