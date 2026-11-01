from fastapi import APIRouter

from app.schemas.route import RouteSearchRequest, RouteSearchResponse
from app.services.route_aggregator import RouteAggregatorService

router = APIRouter()
service = RouteAggregatorService()


@router.post("/search", response_model=RouteSearchResponse)
async def search_routes(request: RouteSearchRequest):
    options = await service.search_routes(request)
    recommended = options[0] if options else None
    return RouteSearchResponse(
        query=request,
        options=options,
        recommended_route_id=recommended.id if recommended else "",
    )
