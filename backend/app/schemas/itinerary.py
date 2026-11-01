from pydantic import BaseModel, Field

from app.schemas.route import RouteOption


class ItineraryRequest(BaseModel):
    source: str = Field(..., min_length=2, max_length=80)
    destination: str = Field(..., min_length=2, max_length=80)
    days: int = Field(3, ge=1, le=14)
    route: RouteOption
    interests: list[str] = []
    traveler_profile: str = "balanced"
    traveler_note: str = ""


class ItineraryResponse(BaseModel):
    summary: str
    itinerary: list[dict]
    style_label: str | None = None
    stay_area: str | None = None
    signature_food: str | None = None
    mobility_tip: str | None = None
    weather_hint: str | None = None
    packing_essentials: list[str] = []
    local_advisory: str | None = None
