from fastapi import APIRouter, HTTPException

from app.schemas.recommendation import RecommendationRequest, RecommendationResponse
from app.services.ai_service import AIService

router = APIRouter()
ai_service = AIService()


@router.post("", response_model=RecommendationResponse)
async def recommend_route(request: RecommendationRequest):
    if not request.options:
        raise HTTPException(status_code=400, detail="No route options provided")

    best_route = sorted(request.options, key=lambda option: option.score or 0, reverse=True)[0]
    explanation = await ai_service.generate_recommendation(request.query, best_route, request.options)
    ranking_summary = [
        f"{route.mode.title()} via {route.provider}: score {route.score}, INR {route.price:.0f}, {route.duration_minutes} mins"
        for route in request.options[:3]
    ]
    return RecommendationResponse(
        best_route=best_route,
        explanation=explanation,
        ranking_summary=ranking_summary,
    )
