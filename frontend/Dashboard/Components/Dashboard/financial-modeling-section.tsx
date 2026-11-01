import { Card } from "@/components/ui/card";
import TripCostCalculator from "@/components/results/TripCostCalculator";

interface FinancialModelingSectionProps {
  route: any;
  destination: string;
}

export function FinancialModelingSection({
  route,
  destination,
}: FinancialModelingSectionProps) {
  return (
    <section id="financial-modeling" className="scroll-mt-24 space-y-6">
      <Card className="border-sidebar-border bg-card p-6 shadow-xs">
        <TripCostCalculator
          route={route}
          destination={destination}
          initialDays={3}
        />
      </Card>
    </section>
  );
}
