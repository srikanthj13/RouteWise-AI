from app.db.repositories.route_cache_repo import RouteCacheRepository
from app.schemas.route import RouteOption, RouteSearchRequest
from app.services.scoring_service import ScoringService
from app.services.travel_intelligence import (
    build_bus_options,
    build_flight_options,
    build_market_context,
    build_multimodal_options,
    build_train_options,
)


class RouteAggregatorService:
    def __init__(self):
        self.scoring_service = ScoringService()
        self.cache_repo = RouteCacheRepository()

    def _cache_key(self, query: RouteSearchRequest) -> str:
        return (
            f"{query.source.lower()}::{query.destination.lower()}::{query.journey_date.isoformat()}"
            f"::{query.budget}::{query.preference}"
        )

    async def search_routes(self, query: RouteSearchRequest) -> list[RouteOption]:
        cache_key = self._cache_key(query)
        cached = await self.cache_repo.get(cache_key)
        if cached and cached.get("payload", {}).get("options"):
            return [RouteOption.model_validate(item) for item in cached["payload"]["options"]]

        context = build_market_context(query)
        distance_km = context.get("distance_km", 400.0)
        routes: list[RouteOption] = []
        routes.extend(build_flight_options(query, context))
        routes.extend(build_train_options(query, context))
        routes.extend(build_bus_options(query, context))
        routes.extend(build_multimodal_options(query, context))

        # Calculate Carbon Footprint and Eco Score
        for route in routes:
            if route.mode == "train":
                route.co2_kg = round(distance_km * 0.024, 1)
                route.eco_badge = "Green Choice (~85% lower CO₂)"
            elif route.mode == "bus":
                route.co2_kg = round(distance_km * 0.042, 1)
                route.eco_badge = "Low Impact Surface (~70% lower CO₂)"
            elif route.mode == "flight":
                route.co2_kg = round(distance_km * 0.160, 1)
                route.eco_badge = "High Speed Transit"
            else:
                route.co2_kg = round(distance_km * 0.082, 1)
                route.eco_badge = "Intermodal Eco-Balanced"

        ranked_routes = self.scoring_service.rank_routes(routes, query.budget, query.preference)
        await self.cache_repo.upsert(
            cache_key,
            {"options": [route.model_dump(mode="json") for route in ranked_routes]},
        )
        return ranked_routes
