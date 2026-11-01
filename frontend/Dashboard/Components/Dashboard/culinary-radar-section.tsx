import { Card } from "@/components/ui/card";
import CulinaryCompass from "@/components/results/CulinaryCompass";

interface CulinaryRadarSectionProps {
  source: string;
  destination: string;
}

export function CulinaryRadarSection({
  source,
  destination,
}: CulinaryRadarSectionProps) {
  return (
    <section id="culinary-radar" className="scroll-mt-24 space-y-6">
      <Card className="border-sidebar-border bg-card p-6 shadow-xs">
        <CulinaryCompass
          source={source}
          destination={destination}
        />
      </Card>
    </section>
  );
}
