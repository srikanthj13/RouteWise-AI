from pydantic import BaseModel

from app.schemas.route import RouteOption, RouteSearchRequest


class RecommendationRequest(BaseModel):
    query: RouteSearchRequest
    options: list[RouteOption]


class RecommendationResponse(BaseModel):
    best_route: RouteOption
    explanation: str
    ranking_summary: list[str]
