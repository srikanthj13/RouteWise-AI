import { Card } from "@/components/ui/card";
import ItineraryPanel from "@/components/results/ItineraryPanel";

interface PersonalizedTravelSectionProps {
  route: any;
  source: string;
  destination: string;
  onGenerate: (payload: any) => Promise<void>;
  itinerary: any;
  loading: boolean;
}

export function PersonalizedTravelSection({
  route,
  source,
  destination,
  onGenerate,
  itinerary,
  loading,
}: PersonalizedTravelSectionProps) {
  return (
    <section id="personalized-travel" className="scroll-mt-24 space-y-6">
      <Card className="border-sidebar-border bg-card p-6 shadow-xs">
        <ItineraryPanel
          route={route}
          source={source}
          destination={destination}
          initialProfile="peaceful"
          initialNote=""
          onGenerate={onGenerate}
          itinerary={itinerary}
          loading={loading}
        />
      </Card>
    </section>
  );
}
