from app.schemas.route import RouteOption
from app.services.scoring_service import ScoringService


def test_rank_routes_prefers_fast_option():
    service = ScoringService()
    routes = [
        RouteOption(
            id="a",
            mode="bus",
            provider="Bus",
            source="A",
            destination="B",
            departure_time="2026-01-01T10:00:00",
            arrival_time="2026-01-01T17:00:00",
            duration_minutes=420,
            price=700,
            booking_source="redBus",
            booking_url="https://www.redbus.in/",
        ),
        RouteOption(
            id="b",
            mode="flight",
            provider="Flight",
            source="A",
            destination="B",
            departure_time="2026-01-01T10:00:00",
            arrival_time="2026-01-01T12:00:00",
            duration_minutes=120,
            price=4200,
            booking_source="Google Flights",
            booking_url="https://www.google.com/travel/flights",
        ),
    ]
    ranked = service.rank_routes(routes, 5000, "fast")
    assert ranked[0].id == "b"
