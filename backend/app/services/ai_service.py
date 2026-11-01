from textwrap import dedent

from app.core.config import settings
from app.schemas.itinerary import ItineraryRequest
from app.schemas.route import RouteOption, RouteSearchRequest
from app.services.destination_profiles import DESTINATION_META, DESTINATION_PROFILES, FALLBACK_PROFILES, PROFILE_LABELS


class AIService:
    @staticmethod
    def _detail_line(place: str, city: str, period: str, traveler_profile: str) -> str:
        period_tone = {
            "morning": "Start early to enjoy softer light and lighter crowds.",
            "afternoon": "Keep this block paced with one anchor stop and one relaxed break.",
            "evening": "Use this slot for atmosphere, views, and a slower close to the day.",
        }
        profile_angle = {
            "peaceful": "This suits travelers who want calm, breathing room, and a softer rhythm.",
            "party": "This works well for travelers who want energy, social scenes, and a livelier tempo.",
            "devotional": "This is ideal for travelers seeking prayer, reflection, and meaningful spiritual time.",
            "family": "This keeps the plan comfortable, practical, and easy to enjoy together.",
        }
        return f"{place}. {period_tone[period]} {profile_angle[traveler_profile]}"

    def build_recommendation_prompt(self, query: RouteSearchRequest, best_route: RouteOption, options: list[RouteOption]) -> str:
        options_summary = "\n".join(
            [
                f"- {route.mode} via {route.provider}: {route.duration_minutes} mins, INR {route.price}, score {route.score}"
                for route in options
            ]
        )
        return dedent(
            f"""
            You are RouteWise AI, a premium travel decision engine.
            User request:
            - Source: {query.source}
            - Destination: {query.destination}
            - Journey date: {query.journey_date.isoformat()}
            - Budget: {f"INR {query.budget}" if query.budget else "No budget constraint"}
            - Preference: {query.preference}

            Best route:
            - Mode: {best_route.mode}
            - Provider: {best_route.provider}
            - Duration: {best_route.duration_minutes} minutes
            - Price: INR {best_route.price}
            - Stops: {best_route.stops}
            - Score: {best_route.score}
            - Booking source: {best_route.booking_source}
            - Data quality: {best_route.data_quality}

            All options:
            {options_summary}

            Write a concise, confident recommendation in 3-4 sentences.
            Explain why the chosen route is best based on time, cost, and preference.
            Mention that prices and availability should be confirmed on the trusted booking source.
            Sound like a helpful travel advisor, not a chatbot.
            """
        ).strip()

    def build_itinerary_prompt(self, request: ItineraryRequest) -> str:
        interests = ", ".join(request.interests) if request.interests else "food, local highlights, convenience"
        return dedent(
            f"""
            You are RouteWise AI creating a practical startup-grade travel itinerary.
            Trip details:
            - From: {request.source}
            - To: {request.destination}
            - Days: {request.days}
            - Journey date: {request.route.departure_time.date().isoformat()}
            - Travel mode: {request.route.mode}
            - Provider: {request.route.provider}
            - Duration: {request.route.duration_minutes} minutes
            - Traveler profile: {request.traveler_profile}
            - Traveler note: {request.traveler_note or "No extra note"}
            - Interests: {interests}

            Return a structured itinerary with:
            - A 1-paragraph summary
            - Day-by-day plan
            - Morning, afternoon, evening suggestions
            - Travel-aware pacing
            """
        ).strip()

    async def generate_recommendation(self, query: RouteSearchRequest, best_route: RouteOption, options: list[RouteOption]) -> str:
        prompt = self.build_recommendation_prompt(query, best_route, options)
        if settings.ai_provider == "openai" and settings.openai_api_key:
            # Production hook: call OpenAI here.
            return f"AI provider hook ready. Replace mock output with OpenAI call using this prompt:\n\n{prompt}"

        if query.preference == "cheap":
            focus = "keeps your spend under control without creating an unreasonable travel day"
        elif query.preference == "fast":
            focus = "gets you there quickest while still staying within a sensible price range"
        else:
            focus = "offers the strongest balance between travel time, price, and overall convenience"

        return (
            f"The {best_route.mode} via {best_route.provider} is the best fit because it {focus}. "
            f"It comes in at INR {best_route.price:.0f} and about {best_route.duration_minutes // 60}h {best_route.duration_minutes % 60}m, "
            f"which gives it the highest overall score against the other available options. "
            f"For this trip, it delivers the most practical trade-off between speed, cost, and journey simplicity. "
            f"Before checkout, confirm final availability and pricing on {best_route.booking_source}."
        )

    async def generate_itinerary(self, request: ItineraryRequest) -> dict:
        destination_key = request.destination.strip().lower()
        traveler_profile = request.traveler_profile if request.traveler_profile in PROFILE_LABELS else "peaceful"
        city_profiles = DESTINATION_PROFILES.get(destination_key, {})
        theme = city_profiles.get(traveler_profile, FALLBACK_PROFILES[traveler_profile])
        meta = DESTINATION_META.get(
            destination_key,
            {
                "stay_area": f"a central stay in {request.destination} with easy access to the main neighborhoods",
                "signature_food": f"one local specialty meal and one reliable neighborhood cafe in {request.destination}",
                "mobility_tip": "cluster nearby stops together and keep buffer time for traffic or local delays",
            },
        )
        taste_label = PROFILE_LABELS[traveler_profile]
        note_suffix = f" {request.traveler_note.strip()}" if request.traveler_note.strip() else ""

        summary = (
            f"A {request.days}-day {taste_label} plan for {request.destination}, shaped around a {request.route.mode} arrival "
            f"via {request.route.provider}. This itinerary favors places and pacing that match the traveler vibe instead of "
            f"showing the same checklist to everyone.{note_suffix}"
        )
        itinerary = []
        for day in range(1, request.days + 1):
            if day == 1:
                itinerary.append(
                    {
                        "day": day,
                        "title": "Arrival and first impression of the city",
                        "morning": f"Travel from {request.source} to {request.destination} using {request.route.provider}.",
                        "afternoon": self._detail_line(theme["afternoon"][0], request.destination, "afternoon", traveler_profile),
                        "evening": self._detail_line(theme["evening"][0], request.destination, "evening", traveler_profile),
                        "highlight": theme["evening"][0],
                        "best_time": "Keep day 1 flexible and avoid overloading it after check-in.",
                        "food_tip": f"Try {meta['signature_food']} on your first evening so the trip opens with a local reference point.",
                        "stay_tip": f"Best stay base for this style: {meta['stay_area']}.",
                        "mobility_tip": meta["mobility_tip"],
                    }
                )
            elif day == request.days:
                itinerary.append(
                    {
                        "day": day,
                        "title": "Closing day with a memorable final stop",
                        "morning": self._detail_line(theme["morning"][(day - 1) % len(theme["morning"])], request.destination, "morning", traveler_profile),
                        "afternoon": "Keep this slot flexible for shopping, a favorite repeat stop, or a slower lunch.",
                        "evening": "Wrap up with an easy final meal and leave enough margin for packing or onward travel.",
                        "highlight": theme["morning"][(day - 1) % len(theme["morning"])],
                        "best_time": "Use the final day for one strong last memory instead of trying to fit in everything.",
                        "food_tip": f"Save space for one signature local meal before departure: {meta['signature_food']}.",
                        "stay_tip": f"If checking out early, stay around {meta['stay_area']} for smoother transfers.",
                        "mobility_tip": meta["mobility_tip"],
                    }
                )
            else:
                itinerary.append(
                    {
                        "day": day,
                        "title": f"Day {day} tuned for a {traveler_profile} traveler",
                        "morning": self._detail_line(theme["morning"][(day - 1) % len(theme["morning"])], request.destination, "morning", traveler_profile),
                        "afternoon": self._detail_line(theme["afternoon"][(day - 1) % len(theme["afternoon"])], request.destination, "afternoon", traveler_profile),
                        "evening": self._detail_line(theme["evening"][(day - 1) % len(theme["evening"])], request.destination, "evening", traveler_profile),
                        "highlight": theme["morning"][(day - 1) % len(theme["morning"])],
                        "best_time": "Anchor the day around one marquee place, then let the rest of the plan breathe.",
                        "food_tip": f"Food suggestion for this day: {meta['signature_food']}.",
                        "stay_tip": f"Neighborhood suggestion: {meta['stay_area']}.",
                        "mobility_tip": meta["mobility_tip"],
                    }
                )
        # Dynamic seasonal weather & packing intelligence
        hill_stations = {"manali", "shimla", "dharamshala", "darjeeling", "gangtok", "ooty", "kodaikanal", "munnar", "leh", "srinagar", "nainital"}
        coastal_cities = {"goa", "mumbai", "chennai", "kochi", "alleppey", "pondicherry", "puri", "gokarna", "varkala", "visakhapatnam"}
        heritage_cities = {"jaipur", "agra", "varanasi", "delhi", "udaipur", "amritsar", "hyderabad", "kolkata", "lucknow", "hampi"}

        is_hill = destination_key in hill_stations or any(w in destination_key for w in ["hill", "valley", "pass", "peak"])
        is_coastal = destination_key in coastal_cities or any(w in destination_key for w in ["beach", "sea", "port", "island"])
        is_heritage = destination_key in heritage_cities or any(w in destination_key for w in ["fort", "palace", "temple", "ghat"])

        if is_hill:
            weather_hint = f"Pleasant to cool mountain climate in {request.destination}. Crisp mornings and sharp drops in evening temperatures."
            packing_essentials = [
                "Layered woolens or thermal fleece for morning/evening chills",
                "Sturdy walking shoes or trail sneakers with good grip",
                "Lip balm, moisturizer, and UV-filtering sunglasses",
                "Portable umbrella / windcheater for sudden mountain showers",
                "Cash reserve (ATMs can run dry at high altitudes)",
            ]
            local_advisory = f"High-altitude advisory: Stay well-hydrated. Verify mountain pass permits or cable car timings 24 hours prior."
        elif is_coastal:
            weather_hint = f"Warm tropical coastal breeze in {request.destination} with moderate humidity and sunny afternoons."
            packing_essentials = [
                "Breathable linen & lightweight cotton clothing",
                "Sunblock lotion (SPF 50+), wide-brim hat, and sunglasses",
                "Quick-dry towels and slip-on beach footwear",
                "Waterproof pouch for phone and transit cards",
                "Mosquito repellent for evening seaside dining",
            ]
            local_advisory = f"Beach safety: Check local flag warnings before ocean swimming. Carry cash for beach shacks and boat rentals."
        elif is_heritage:
            weather_hint = f"Sunny daytime conditions in {request.destination} with cooler early mornings and evenings."
            packing_essentials = [
                "Comfortable slip-on walking shoes (frequent shoe removal at temples/monuments)",
                "Cotton scarves or stoles to cover head/shoulders at sacred monuments",
                "Insulated reusable water bottle to beat monument walk dehydration",
                "Power bank for long photo-heavy sightseeing days",
                "Small backpack with wet wipes and hand sanitizer",
            ]
            local_advisory = f"Heritage tip: Monument entry tickets are best booked via ASI online portal to skip long counter queues."
        else:
            weather_hint = f"Moderate regional conditions in {request.destination}. Clear days with comfortable travel weather."
            packing_essentials = [
                "All-day comfortable walking shoes",
                "Versatile casual wear and a light jacket for air-conditioned transit",
                "Fast-charging power bank and universal travel adapter",
                "Handy digital copies of government ID for hotel check-ins",
                "Basic personal travel medical kit",
            ]
            local_advisory = f"Transit tip: Use app cabs (Uber/Ola) or metered auto-rickshaws. Emergency helpline across India: 112."

        return {
            "summary": summary,
            "itinerary": itinerary,
            "style_label": taste_label,
            "stay_area": meta["stay_area"],
            "signature_food": meta["signature_food"],
            "mobility_tip": meta["mobility_tip"],
            "weather_hint": weather_hint,
            "packing_essentials": packing_essentials,
            "local_advisory": local_advisory,
        }
