import { Card } from "@/components/ui/card";
import ComparisonTable from "@/components/results/ComparisonTable";

interface RouteMatrixSectionProps {
  options: any[];
}

export function RouteMatrixSection({ options = [] }: RouteMatrixSectionProps) {
  return (
    <section id="route-matrix" className="scroll-mt-24 space-y-6">
      <Card className="border-sidebar-border bg-card p-6 shadow-xs">
        <div className="overflow-hidden rounded-xl border border-sidebar-border">
          <ComparisonTable options={options} />
        </div>
      </Card>
    </section>
  );
}
