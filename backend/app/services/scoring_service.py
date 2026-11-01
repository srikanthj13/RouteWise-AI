from app.schemas.route import PreferenceType, RouteOption


class ScoringService:
    @staticmethod
    def calculate_score(
        route: RouteOption,
        budget: float | None,
        max_price: float,
        max_duration: int,
        preference: PreferenceType,
    ) -> float:
        price_score = 1 - (route.price / max_price if max_price else 0)
        duration_score = 1 - (route.duration_minutes / max_duration if max_duration else 0)

        mode_bonus = 0.08 if route.multimodal and preference == "balanced" else 0
        stop_penalty = route.stops * 0.03

        if preference == "cheap":
            weighted = (price_score * 0.65) + (duration_score * 0.25) + mode_bonus
        elif preference == "fast":
            weighted = (duration_score * 0.65) + (price_score * 0.25) + mode_bonus
        else:
            weighted = (price_score * 0.45) + (duration_score * 0.45) + mode_bonus

        budget_bonus = 0.12 if budget and route.price <= budget else 0
        budget_penalty = min(0.28, max(0.0, ((route.price - budget) / budget) * 0.35)) if budget else 0
        final_score = max(0.0, min(1.0, weighted + budget_bonus - budget_penalty - stop_penalty))
        return round(final_score * 100, 2)

    def rank_routes(self, routes: list[RouteOption], budget: float | None, preference: PreferenceType) -> list[RouteOption]:
        if not routes:
            return []

        max_price = max(route.price for route in routes)
        max_duration = max(route.duration_minutes for route in routes)

        ranked = []
        for route in routes:
            route.score = self.calculate_score(route, budget, max_price, max_duration, preference)
            ranked.append(route)

        return sorted(ranked, key=lambda item: item.score or 0, reverse=True)
