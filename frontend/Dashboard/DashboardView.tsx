import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import SearchForm from "@/components/search/SearchForm";
import { useAuth } from "@/context/AuthContext";
import { CulinaryRadarSection } from "./Components/Dashboard/culinary-radar-section";
import { FinancialModelingSection } from "./Components/Dashboard/financial-modeling-section";
import { OverviewSection } from "./Components/Dashboard/overview-section";
import { PersonalizedTravelSection } from "./Components/Dashboard/personalized-travel-section";
import { RealitySimulatorSection } from "./Components/Dashboard/reality-simulator-section";
import { RouteMapSection } from "./Components/Dashboard/route-map-section";
import { RouteMatrixSection } from "./Components/Dashboard/route-matrix-section";
import { RoutesSection } from "./Components/Dashboard/routes-section";
import { DashboardShell } from "./Components/Layout/dashboard-shell";
import {
  DashboardNavigationProvider,
  useDashboardNavigation,
} from "./Components/navigation";

export interface DashboardViewProps {
  searchResult: any;
  bestRoute: any;
  itinerary: any;
  recommendation: any;
  loading: boolean;
  onSearch: (payload: any) => Promise<void>;
  onGenerateItinerary: (payload: any) => Promise<void>;
  onOpenDossier: () => void;
}

function DashboardMainContent({
  searchResult,
  bestRoute,
  itinerary,
  recommendation,
  loading,
  onSearch,
  onGenerateItinerary,
  onOpenDossier,
}: DashboardViewProps) {
  const { activeSection } = useDashboardNavigation();
  const [isEditingSearch, setIsEditingSearch] = useState(false);
  const { savedTrips, saveTrip, isAuthenticated } = useAuth();
  const [justSaved, setJustSaved] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);

  const { source, destination, journey_date, preference } = searchResult.query;

  const hasTrip = Boolean(
    searchResult?.query && (bestRoute || (searchResult?.options && searchResult.options.length > 0))
  );

  // Check if current trip is already saved to prevent accidental duplicates
  const isTripSaved = useMemo(() => {
    if (!savedTrips?.length || !source || !destination) return false;
    const cleanSrc = source.trim().toLowerCase();
    const cleanDst = destination.trim().toLowerCase();

    return savedTrips.some((t: any) => {
      const srcMatch = (t.source || "").trim().toLowerCase() === cleanSrc;
      const dstMatch = (t.destination || "").trim().toLowerCase() === cleanDst;
      const dateMatch = !journey_date || !t.journey_date || t.journey_date === journey_date;
      const modeMatch =
        !bestRoute?.mode || !t.mode || t.mode.toLowerCase() === bestRoute.mode.toLowerCase();
      const typeMatch = itinerary ? t.type === "itinerary" : true;
      return srcMatch && dstMatch && dateMatch && modeMatch && typeMatch;
    });
  }, [savedTrips, source, destination, journey_date, bestRoute?.mode, itinerary]);

  async function handleBookmarkTrip() {
    if (!hasTrip) return;

    if (!isAuthenticated) {
      setSaveStatus("Sign in to save this trip.");
      setTimeout(() => setSaveStatus(null), 4000);
      return;
    }

    if (isTripSaved) {
      setSaveStatus("Trip already saved in Saved Trips");
      setTimeout(() => setSaveStatus(null), 3000);
      return;
    }

    try {
      const currentMode = bestRoute?.mode || "transit";
      const tripTitle = itinerary
        ? `${itinerary?.itinerary?.length || 3}-Day ${destination} Plan (${itinerary.style_label || preference || "Curated"})`
        : `${source} to ${destination} via ${bestRoute?.provider || currentMode.toUpperCase()}`;

      await saveTrip({
        type: itinerary ? "itinerary" : "route",
        title: tripTitle,
        source,
        destination,
        journey_date,
        preference,
        mode: currentMode,
        provider: bestRoute?.provider,
        price: bestRoute?.price,
        duration_minutes: bestRoute?.duration_minutes,
        co2_kg: bestRoute?.co2_kg,
        booking_url: bestRoute?.booking_url,
        summary:
          itinerary?.summary ||
          `${currentMode.toUpperCase()} journey connecting ${source} and ${destination}`,
        stay_area: itinerary?.stay_area,
        signature_food: itinerary?.signature_food,
        days: itinerary?.itinerary?.length || 3,
        itinerary_data: itinerary || undefined,
        route_data: bestRoute || undefined,
        search_query: searchResult?.query || undefined,
      });

      setJustSaved(true);
      setSaveStatus("Journey saved to Saved Trips!");
      setTimeout(() => {
        setJustSaved(false);
        setSaveStatus(null);
      }, 3000);
    } catch (err: any) {
      console.error("Failed to bookmark trip:", err);
      setSaveStatus("Could not save trip. Please try again.");
      setTimeout(() => setSaveStatus(null), 3000);
    }
  }

  // Carbon footprint comparative savings
  const ecoSavings = useMemo(() => {
    if (!searchResult?.options) return null;
    const flightRoute = searchResult.options.find((r: any) => r.mode === "flight");
    const trainRoute = searchResult.options.find((r: any) => r.mode === "train");
    if (flightRoute && trainRoute && flightRoute.co2_kg && trainRoute.co2_kg) {
      const saved = Math.round(flightRoute.co2_kg - trainRoute.co2_kg);
      return {
        flightCo2: flightRoute.co2_kg,
        trainCo2: trainRoute.co2_kg,
        savedKg: Math.max(saved, 5),
      };
    }
    return null;
  }, [searchResult]);

  // Reset scroll container to top whenever switching active sections
  useEffect(() => {
    const scrollContainer = document.getElementById("dashboard-scroll-container");
    if (scrollContainer) {
      scrollContainer.scrollTop = 0;
    }
  }, [activeSection]);

  async function handleSearchSubmit(payload: any) {
    await onSearch(payload);
    setIsEditingSearch(false);
  }

  // Render ONLY the currently selected section
  function renderActiveSection() {
    switch (activeSection) {
      case "overview":
        return (
          <OverviewSection
            searchResult={searchResult}
            bestRoute={bestRoute}
            recommendation={recommendation}
            ecoSavings={ecoSavings}
            onOpenDossier={onOpenDossier}
            onToggleEditSearch={() => setIsEditingSearch((prev) => !prev)}
          />
        );
      case "route-map":
        return (
          <RouteMapSection
            source={source}
            destination={destination}
            bestRoute={bestRoute}
            itinerary={itinerary}
            availableRoutes={searchResult.options || []}
          />
        );
      case "routes":
        return (
          <RoutesSection
            options={searchResult.options || []}
            bestRouteId={bestRoute?.id}
          />
        );
      case "route-matrix":
        return (
          <RouteMatrixSection
            options={searchResult.options || []}
          />
        );
      case "reality-simulator":
        return (
          <RealitySimulatorSection
            source={source}
            destination={destination}
            options={searchResult.options || []}
          />
        );
      case "financial-modeling":
        return (
          <FinancialModelingSection
            route={bestRoute}
            destination={destination}
          />
        );
      case "culinary-radar":
        return (
          <CulinaryRadarSection
            source={source}
            destination={destination}
          />
        );
      case "personalized-travel":
        return (
          <PersonalizedTravelSection
            route={bestRoute}
            source={source}
            destination={destination}
            onGenerate={onGenerateItinerary}
            itinerary={itinerary}
            loading={loading}
          />
        );
      default:
        return (
          <OverviewSection
            searchResult={searchResult}
            bestRoute={bestRoute}
            recommendation={recommendation}
            ecoSavings={ecoSavings}
            onOpenDossier={onOpenDossier}
            onToggleEditSearch={() => setIsEditingSearch((prev) => !prev)}
          />
        );
    }
  }

  return (
    <DashboardShell
      onOpenDossier={onOpenDossier}
      onBookmarkTrip={handleBookmarkTrip}
      isTripSaved={isTripSaved}
      hasTrip={hasTrip}
      justSaved={justSaved}
      saveStatus={saveStatus}
    >
      <div className="w-full p-4 sm:p-6 lg:p-8 space-y-6 pb-12">
        {/* Collapsible Edit Search Drawer */}
        {isEditingSearch && (
          <div className="rounded-2xl border border-sidebar-border bg-sidebar p-5 shadow-lg animate-in fade-in-0 duration-200">
            <div className="flex items-center justify-between pb-2.5 border-b border-sidebar-border mb-3.5">
              <span className="font-mono text-xs font-semibold text-muted-foreground">
                Corridor Parameters:
              </span>
              <button
                type="button"
                onClick={() => setIsEditingSearch(false)}
                className="text-xs font-mono text-muted-foreground hover:text-foreground cursor-pointer px-2 py-0.5 rounded-md border border-sidebar-border"
              >
                Close
              </button>
            </div>
            <SearchForm
              onSearch={handleSearchSubmit}
              loading={loading}
              initialValues={{
                source,
                destination,
                journey_date,
                preference,
              }}
              compact
            />
          </div>
        )}

        {/* ── ONLY THE CURRENTLY SELECTED SECTION IS DISPLAYED ── */}
        {renderActiveSection()}

        {/* Floating feedback notification with Sign In action */}
        {saveStatus && (
          <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl border border-sidebar-border bg-sidebar/95 px-4 py-3 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-bottom-3 duration-200 text-xs font-semibold text-foreground">
            <span>{saveStatus}</span>
            {!isAuthenticated && (
              <Link
                to="/account"
                className="rounded-lg bg-foreground text-background px-2.5 py-1 text-xs font-bold hover:opacity-90 transition cursor-pointer"
              >
                Sign In
              </Link>
            )}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

export default function DashboardView(props: DashboardViewProps) {
  return (
    <DashboardNavigationProvider initialSection="overview">
      <DashboardMainContent {...props} />
    </DashboardNavigationProvider>
  );
}
