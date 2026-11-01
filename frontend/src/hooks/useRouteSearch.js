import { useState } from "react";

import { generateItinerary, getRecommendation, searchRoutes } from "../api/routes";

export function useRouteSearch() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function runSearch(query) {
    setLoading(true);
    setError("");

    try {
      const searchResult = await searchRoutes(query);
      if (!searchResult.options || searchResult.options.length === 0) {
        throw new Error("We couldn't build routes for that pair yet. Try another city pair or a nearby major city.");
      }
      return { searchResult };
    } catch (err) {
      setError(err.message || "Unable to fetch routes");
      throw err;
    } finally {
      setLoading(false);
    }
  }

  async function fetchRecommendation(query, options) {
    setLoading(true);
    setError("");

    try {
      return await getRecommendation({ query, options });
    } catch (err) {
      setError(err.message || "Unable to fetch recommendation");
      throw err;
    } finally {
      setLoading(false);
    }
  }

  async function buildItinerary(payload) {
    setLoading(true);
    setError("");

    try {
      return await generateItinerary(payload);
    } catch (err) {
      setError(err.message || "Unable to generate itinerary");
      throw err;
    } finally {
      setLoading(false);
    }
  }

  return { loading, error, runSearch, fetchRecommendation, buildItinerary };
}
