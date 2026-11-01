import { Card } from "@/components/ui/card";
import DoorToDoorSimulator from "@/components/results/DoorToDoorSimulator";

interface RealitySimulatorSectionProps {
  source: string;
  destination: string;
  options: any[];
}

export function RealitySimulatorSection({
  source,
  destination,
  options = [],
}: RealitySimulatorSectionProps) {
  return (
    <section id="reality-simulator" className="scroll-mt-24 space-y-6">
      <Card className="border-sidebar-border bg-card p-6 shadow-xs">
        <DoorToDoorSimulator
          source={source}
          destination={destination}
          options={options}
        />
      </Card>
    </section>
  );
}
