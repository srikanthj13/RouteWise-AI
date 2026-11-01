import { useEffect, useMemo, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";

import DashboardView from "@dashboard/DashboardView";
import ErrorState from "../components/common/ErrorState";
import TripDossierModal from "../components/results/TripDossierModal";
import SearchForm from "../components/search/SearchForm";
import { useRouteSearch } from "../hooks/useRouteSearch";

function BookingPage() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { loading, error, runSearch, buildItinerary, fetchRecommendation } = useRouteSearch();

  // Search result state from router state or null
  const [searchResult, setSearchResult] = useState(() => {
    return location.state?.searchResult || null;
  });

  const [isDossierOpen, setIsDossierOpen] = useState(false);
  const [itinerary, setItinerary] = useState(null);
  const [recommendation, setRecommendation] = useState(null);

  const urlSource = searchParams.get("source");
  const urlDestination = searchParams.get("destination");
  const urlDate = searchParams.get("date");
  const urlPreference = searchParams.get("preference");

  // Auto-fetch if arrived with URL params or bookmark
  useEffect(() => {
    if (!searchResult && urlSource && urlDestination) {
      const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      const query = {
        source: urlSource,
        destination: urlDestination,
        journey_date: urlDate || tomorrow,
        preference: urlPreference || "balanced",
      };
      runSearch(query)
        .then((res) => {
          if (res?.searchResult) {
            setSearchResult(res.searchResult);
          }
        })
        .catch((err) => {
          console.error("Auto search from URL query failed:", err);
        });
    }
  }, [urlSource, urlDestination, urlDate, urlPreference, searchResult, runSearch]);

  // Primary search submit handler
  async function handlePerformSearch(payload) {
    try {
      const res = await runSearch(payload);
      if (res?.searchResult) {
        setSearchResult(res.searchResult);
        setItinerary(null);
        setRecommendation(null);
        setSearchParams({
          source: payload.source,
          destination: payload.destination,
          date: payload.journey_date,
          preference: payload.preference,
        });
      }
    } catch (err) {
      console.error("Search execution failed:", err);
    }
  }

  // Itinerary generation handler
  async function handleGenerateItinerary(payload) {
    try {
      if (searchResult?.query && searchResult?.options) {
        const rec = await fetchRecommendation(searchResult.query, searchResult.options);
        setRecommendation(rec);
      }
      const plan = await buildItinerary(payload);
      setItinerary(plan);
    } catch (err) {
      console.error("Failed to generate plan:", err);
    }
  }

  // Best Route computation using backend scoring
  const bestRoute = useMemo(() => {
    if (!searchResult?.options || searchResult.options.length === 0) return null;
    return (
      searchResult.options.find((r) => r.id === searchResult.recommended_route_id) ||
      searchResult.options[0]
    );
  }, [searchResult]);

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. INITIAL SEARCH SCREEN (WHEN NO SEARCH HAS BEEN RUN YET)
  // ─────────────────────────────────────────────────────────────────────────────
  if (!searchResult) {
    return (
      <main className="min-h-screen w-full px-4 sm:px-6 lg:px-8 pt-20 pb-12 bg-transparent transition-colors duration-300 flex flex-col justify-center items-center">
        <div className="w-full max-w-5xl 2xl:max-w-6xl mx-auto my-auto flex flex-col justify-center">
          {/* Booking Box Only */}
          <SearchForm
            onSearch={handlePerformSearch}
            loading={loading}
            initialValues={{
              source: urlSource || "Delhi",
              destination: urlDestination || "Jaipur",
              journey_date: urlDate || new Date(Date.now() + 86400000).toISOString().slice(0, 10),
              preference: urlPreference || "balanced",
            }}
          />

          {error && (
            <div className="mt-6 max-w-5xl 2xl:max-w-6xl w-full mx-auto">
              <ErrorState message={error} />
            </div>
          )}
        </div>
      </main>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. CONTAINED TRAVEL INTELLIGENCE WORKSPACE (UPON SUCCESSFUL SEARCH)
  // ─────────────────────────────────────────────────────────────────────────────
  return (
    <main className="min-h-screen pt-24 sm:pt-28 pb-10 px-3 sm:px-6 lg:px-8 bg-transparent transition-colors duration-300 flex flex-col justify-start items-center">
      <div className="w-full max-w-7xl 2xl:max-w-[1440px] mx-auto">
        <DashboardView
          searchResult={searchResult}
          bestRoute={bestRoute}
          itinerary={itinerary}
          recommendation={recommendation}
          loading={loading}
          onSearch={handlePerformSearch}
          onGenerateItinerary={handleGenerateItinerary}
          onOpenDossier={() => setIsDossierOpen(true)}
        />
      </div>

      {/* Official Executive Trip Dossier Modal */}
      <TripDossierModal
        isOpen={isDossierOpen}
        onClose={() => setIsDossierOpen(false)}
        searchResult={searchResult}
        bestRoute={bestRoute}
        itinerary={itinerary}
      />
    </main>
  );
}

export default BookingPage;
