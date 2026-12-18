from fastapi import APIRouter

from app.api.v1.endpoints import itinerary, recommendation, routes

api_router = APIRouter()
api_router.include_router(routes.router, prefix="/routes", tags=["routes"])
api_router.include_router(recommendation.router, prefix="/recommendation", tags=["recommendation"])
api_router.include_router(itinerary.router, prefix="/itinerary", tags=["itinerary"])
