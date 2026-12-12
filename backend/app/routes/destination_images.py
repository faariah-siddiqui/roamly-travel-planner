
from fastapi import APIRouter, HTTPException
from urllib.request import Request, urlopen
from urllib.parse import urlencode
import json

router = APIRouter(
    prefix="/destination-images",
    tags=["Destination Images"]
)


@router.get("/{destination}")
def get_destination_image(destination: str):
    params = {
        "action": "query",
        "format": "json",
        "generator": "search",
        "gsrsearch": destination,
        "gsrnamespace": 6,
        "gsrlimit": 10,
        "prop": "imageinfo",
        "iiprop": "url",
        "iiurlwidth": 900
    }

    url = (
        "https://commons.wikimedia.org/w/api.php?"
        + urlencode(params)
    )

    request = Request(
        url,
        headers={"User-Agent": "RoamlyTravelPlanner/1.0"}
    )

    try:
        with urlopen(request, timeout=15) as response:
            data = json.loads(response.read().decode("utf-8"))

        pages = data.get("query", {}).get("pages", {})

        for page in pages.values():
            image_info = page.get("imageinfo", [])

            if image_info:
                image_url = image_info[0].get("thumburl")

                if image_url:
                    return {
                        "destination": destination,
                        "image_url": image_url
                    }

        raise HTTPException(
            status_code=404,
            detail="No destination image found."
        )

    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail=f"Image search failed: {str(error)}"
        )
