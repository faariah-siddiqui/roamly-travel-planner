
from fastapi import APIRouter, HTTPException, Header
from pydantic import BaseModel, Field
from typing import Optional, Any

from app.database import get_client

router = APIRouter(
    prefix="/packing",
    tags=["Saved Packing Lists"]
)


class PackingChecklistRequest(BaseModel):
    destination: str
    country: str
    duration: int = Field(..., ge=1, le=365)
    season: str
    categories: list[dict[str, Any]]
    checked_items: list[str] = Field(default_factory=list)


def get_user_client(token: str):
    try:
        client = get_client()

        response = client.auth.get_user(token)

        if not response.user:
            raise HTTPException(
                status_code=401,
                detail="Invalid or expired session."
            )

        client.postgrest.auth(token)

        return client, response.user

    except HTTPException:
        raise

    except Exception as e:
        print("PACKING AUTH ERROR:", str(e))
        raise HTTPException(
            status_code=401,
            detail="Authentication failed."
        )


@router.post("/save")
def save_packing_list(
    request: PackingChecklistRequest,
    authorization: Optional[str] = Header(None)
):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Please log in to save your checklist."
        )

    token = authorization.split(" ", 1)[1]
    client, user = get_user_client(token)

    try:
        result = client.table("packing_checklists").insert({
            "user_id": user.id,
            "destination": request.destination,
            "country": request.country,
            "duration": request.duration,
            "season": request.season,
            "categories": request.categories,
            "checked_items": request.checked_items
        }).execute()

        return {
            "message": "Packing checklist saved successfully.",
            "data": result.data
        }

    except Exception as e:
        print("Save packing list error:", str(e))
        raise HTTPException(status_code=500, detail="Unable to save packing checklist.")


@router.get("/saved")
def get_saved_packing_lists(
    authorization: Optional[str] = Header(None)
):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Please log in to view saved checklists."
        )

    token = authorization.split(" ", 1)[1]
    client, user = get_user_client(token)

    try:
        result = (
            client.table("packing_checklists")
            .select("*")
            .eq("user_id", user.id)
            .order("created_at", desc=True)
            .execute()
        )

        return result.data

    except Exception as e:
        print("Get packing lists error:", str(e))
        raise HTTPException(status_code=500, detail="Unable to retrieve packing checklists.")


@router.put("/update/{checklist_id}")
def update_packing_list(
    checklist_id: str,
    request: PackingChecklistRequest,
    authorization: Optional[str] = Header(None)
):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Please log in to update your checklist."
        )

    token = authorization.split(" ", 1)[1]
    client, user = get_user_client(token)

    try:
        result = (
            client.table("packing_checklists")
            .update({
                "destination": request.destination,
                "country": request.country,
                "duration": request.duration,
                "season": request.season,
                "categories": request.categories,
                "checked_items": request.checked_items
            })
            .eq("id", checklist_id)
            .eq("user_id", user.id)
            .execute()
        )

        if not result.data:
            raise HTTPException(
                status_code=404,
                detail="Packing checklist not found."
            )

        return {
            "message": "Packing checklist updated successfully.",
            "data": result.data
        }

    except HTTPException:
        raise

    except Exception as e:
        print("Update packing list error:", str(e))
        raise HTTPException(status_code=500, detail="Unable to update packing checklist.")


@router.delete("/delete/{checklist_id}")
def delete_packing_list(
    checklist_id: str,
    authorization: Optional[str] = Header(None)
):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Please log in to delete your checklist."
        )

    token = authorization.split(" ", 1)[1]
    client, user = get_user_client(token)

    try:
        result = (
            client.table("packing_checklists")
            .delete()
            .eq("id", checklist_id)
            .eq("user_id", user.id)
            .execute()
        )

        if not result.data:
            raise HTTPException(
                status_code=404,
                detail="Packing checklist not found."
            )

        return {
            "message": "Packing checklist deleted successfully."
        }

    except HTTPException:
        raise

    except Exception as e:
        print("Delete packing list error:", str(e))
        raise HTTPException(status_code=500, detail="Unable to delete packing checklist.")
