
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes.itinerary import router as itinerary_router
from app.database import supabase
from app.routes.auth import router as auth_router
from app.routes.saved_trips import router as saved_trips_router
from app.routes.destination_images import router as destination_images_router
from app.routes.packing import router as packing_router

app = FastAPI(
    title="Personalized Travel Itinerary Planner",
    description="AI-powered personalized travel planning API",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://roamly-travel-planner-9cvy8r3ry-roamly-project.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(itinerary_router, prefix="/api")
app.include_router(auth_router, prefix="/api")
app.include_router(saved_trips_router, prefix="/api")
app.include_router(destination_images_router, prefix="/api")
app.include_router(packing_router, prefix="/api")



@app.get("/")
def home():
    return {
        "message": "Travel Planner API is running!"
    }


@app.get("/health")
def health_check():
    try:
        supabase.table("test_connection").select("*").limit(1).execute()

        return {
            "status": "healthy",
            "database": "connected"
        }

    except Exception as e:
        return {
            "status": "healthy",
            "database": "disconnected",
            "error": str(e)
        }
