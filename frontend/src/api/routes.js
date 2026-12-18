import { invokeSidecarApi } from "../platform/backendBridge";

export function searchRoutes(payload) {
  return invokeSidecarApi("POST", "/api/v1/routes/search", payload);
}

export function getRecommendation(payload) {
  return invokeSidecarApi("POST", "/api/v1/recommendation", payload);
}

export function generateItinerary(payload) {
  return invokeSidecarApi("POST", "/api/v1/itinerary/generate", payload);
}
