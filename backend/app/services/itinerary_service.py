from app.db.repositories.itinerary_repo import ItineraryRepository
from app.schemas.itinerary import ItineraryRequest
from app.services.ai_service import AIService


class ItineraryService:
    def __init__(self):
        self.ai_service = AIService()
        self.repository = ItineraryRepository()

    async def generate(self, request: ItineraryRequest) -> dict:
        itinerary = await self.ai_service.generate_itinerary(request)
        await self.repository.create(
            {
                "source": request.source,
                "destination": request.destination,
                "days": request.days,
                "route_id": request.route.id,
                "payload": itinerary,
            }
        )
        return itinerary
