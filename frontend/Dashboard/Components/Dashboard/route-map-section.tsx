import { Card } from "@/components/ui/card";
import RouteMap from "@/components/results/RouteMap";

interface RouteMapSectionProps {
  source: string;
  destination: string;
  bestRoute: any;
  itinerary: any;
  availableRoutes: any[];
}

export function RouteMapSection({
  source,
  destination,
  bestRoute,
  itinerary,
  availableRoutes,
}: RouteMapSectionProps) {
  return (
    <section id="route-map" className="scroll-mt-24 space-y-6">
      <Card className="border-sidebar-border bg-card p-6 shadow-xs">
        <RouteMap
          source={source}
          destination={destination}
          route={bestRoute}
          itinerary={itinerary}
          availableRoutes={availableRoutes}
        />
      </Card>
    </section>
  );
}
