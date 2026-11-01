from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field


PreferenceType = Literal["cheap", "fast", "balanced"]
ModeType = Literal["train", "flight", "bus", "multimodal"]


class RouteSearchRequest(BaseModel):
    source: str = Field(..., min_length=2, max_length=80)
    destination: str = Field(..., min_length=2, max_length=80)
    journey_date: date
    budget: float | None = Field(None, gt=0)
    preference: PreferenceType = "balanced"


class RouteSegment(BaseModel):
    mode: ModeType
    provider: str
    source: str
    destination: str
    departure_time: datetime
    arrival_time: datetime
    duration_minutes: int
    price: float
    booking_source: str | None = None
    booking_url: str | None = None
    train_number: str | None = None
    bus_number: str | None = None


class RouteOption(BaseModel):
    id: str
    mode: ModeType
    provider: str
    source: str
    destination: str
    departure_time: datetime
    arrival_time: datetime
    duration_minutes: int
    price: float
    currency: str = "INR"
    stops: int = 0
    multimodal: bool = False
    segments: list[RouteSegment] = []
    score: float | None = None
    tags: list[str] = []
    booking_label: str | None = None
    booking_source: str | None = None
    booking_url: str | None = None
    data_quality: Literal["estimated", "live"] = "estimated"
    purchase_notice: str | None = None
    departure_point: str | None = None
    arrival_point: str | None = None
    train_number: str | None = None
    bus_number: str | None = None
    co2_kg: float | None = None
    eco_badge: str | None = None


class RouteSearchResponse(BaseModel):
    query: RouteSearchRequest
    options: list[RouteOption]
    recommended_route_id: str

