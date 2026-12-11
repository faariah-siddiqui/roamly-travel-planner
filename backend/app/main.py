
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes.itinerary import router as itinerary_router

app = FastAPI(
    title="Personalized Travel Itinerary Planner",
    description="AI-powered personalized travel planning API",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(itinerary_router, prefix="/api")

@app.get("/")
def home():
    return {
        "message": "Travel Planner API is running!"
    }

@app.get("/health")
def health_check():
    return {"status": "healthy"}
