import request from "./client";

export function searchRoutes(payload) {
  return request("/routes/search", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function getRecommendation(payload) {
  return request("/recommendation", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function generateItinerary(payload) {
  return request("/itinerary/generate", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}
