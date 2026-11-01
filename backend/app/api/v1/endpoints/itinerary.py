from fastapi import APIRouter

from app.schemas.itinerary import ItineraryRequest, ItineraryResponse
from app.services.itinerary_service import ItineraryService

router = APIRouter()
service = ItineraryService()


@router.post("/generate", response_model=ItineraryResponse)
async def generate_itinerary(request: ItineraryRequest):
    itinerary = await service.generate(request)
    return ItineraryResponse(**itinerary)
