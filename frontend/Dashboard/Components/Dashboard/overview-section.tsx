import {
  ArrowRight,
  CalendarDays,
  FileText,
  Info,
  Leaf,
  SlidersHorizontal,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import RecommendationCard from "@/components/results/RecommendationCard";
import { formatCurrency } from "@/utils/formatCurrency";
import { formatDuration } from "@/utils/formatDuration";

interface OverviewSectionProps {
  searchResult: any;
  bestRoute: any;
  recommendation: any;
  ecoSavings: {
    flightCo2: number;
    trainCo2: number;
    savedKg: number;
  } | null;
  onOpenDossier: () => void;
  onToggleEditSearch: () => void;
}

function preferenceDisplay(pref?: string) {
  if (pref === "cheap") return "Affordable";
  if (pref === "fast") return "Fast";
  return "Balanced";
}

export function OverviewSection({
  searchResult,
  bestRoute,
  recommendation,
  ecoSavings,
  onOpenDossier,
  onToggleEditSearch,
}: OverviewSectionProps) {
  const { source, destination, journey_date, preference } = searchResult.query;
  const prefLabel = preferenceDisplay(preference);

  const hasMultimodal = searchResult.options?.some((r: any) => r.mode === "multimodal");
  const hasFlights = searchResult.options?.some((r: any) => r.mode === "flight");
  const isMultimodalSynthesized = hasMultimodal && !hasFlights;

  return (
    <section id="overview" className="scroll-mt-24 space-y-6">
      <Card className="border-sidebar-border bg-card p-6 sm:p-8 shadow-xs space-y-6">
        {/* Corridor Context Banner with Quick Actions */}
        <div className="flex flex-col gap-4 rounded-xl border border-sidebar-border bg-secondary/50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-lg sm:text-xl font-bold tracking-tight text-foreground">
              <span>{source}</span>
              <ArrowRight className="size-4 text-muted-foreground" />
              <span>{destination}</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CalendarDays className="size-3.5" />
                <span>{journey_date}</span>
              </span>
              <span>&bull;</span>
              <span>Strategy: <strong className="text-foreground font-semibold">{prefLabel}</strong></span>
              <span>&bull;</span>
              <span>{searchResult.options?.length || 0} transit options evaluated</span>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onToggleEditSearch}
              className="text-xs font-semibold cursor-pointer"
            >
              <SlidersHorizontal className="size-3.5" />
              <span>Edit Search</span>
            </Button>
            <Button
              type="button"
              variant="default"
              size="sm"
              onClick={onOpenDossier}
              className="text-xs font-semibold cursor-pointer"
            >
              <FileText className="size-3.5" />
              <span>Export Dossier</span>
            </Button>
          </div>
        </div>

        {/* Multimodal Smart Combo Notice if no direct flights operating */}
        {isMultimodalSynthesized && (
          <div className="flex items-start gap-3 rounded-xl border border-sidebar-border bg-secondary/40 p-4 text-foreground">
            <Info className="size-5 shrink-0 text-muted-foreground mt-0.5" />
            <div className="space-y-1">
              <p className="font-mono text-xs font-bold uppercase tracking-wider">
                Smart Airport Hub Connection Active
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                Direct commercial flights are unavailable because one or both cities do not host an operating commercial passenger airport. RouteWise has automatically synthesized a <strong>Smart Combo</strong> connecting you through the nearest regional airport hub via express rail or feeder transit.
              </p>
            </div>
          </div>
        )}

        {/* 4 Stat Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card size="sm" className="space-y-4 border-sidebar-border bg-secondary/60 shadow-none">
            <CardHeader className="p-0">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Optimal Ranked Route
              </span>
            </CardHeader>
            <CardContent className="p-0 space-y-1">
              <p className="text-base font-bold text-foreground truncate">
                {bestRoute ? `${bestRoute.mode.toUpperCase()} via ${bestRoute.provider}` : "N/A"}
              </p>
              <p className="font-mono text-xs text-muted-foreground">
                {bestRoute ? `Score: ${bestRoute.score} / 100` : "—"}
              </p>
            </CardContent>
          </Card>

          <Card size="sm" className="space-y-4 border-sidebar-border bg-secondary/60 shadow-none">
            <CardHeader className="p-0">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Estimated Transit Fare
              </span>
            </CardHeader>
            <CardContent className="p-0 space-y-1">
              <p className="text-base font-bold text-foreground">
                {bestRoute ? formatCurrency(bestRoute.price) : "—"}
              </p>
              <p className="font-mono text-xs text-muted-foreground">
                Base fare for recommended mode
              </p>
            </CardContent>
          </Card>

          <Card size="sm" className="space-y-4 border-sidebar-border bg-secondary/60 shadow-none">
            <CardHeader className="p-0">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Total Transit Duration
              </span>
            </CardHeader>
            <CardContent className="p-0 space-y-1">
              <p className="text-base font-bold text-foreground">
                {bestRoute ? formatDuration(bestRoute.duration_minutes) : "—"}
              </p>
              <p className="font-mono text-xs text-muted-foreground">
                {bestRoute?.stops === 0 ? "Non-stop direct transit" : `${bestRoute?.stops || 0} stops`}
              </p>
            </CardContent>
          </Card>

          <Card size="sm" className="space-y-4 border-sidebar-border bg-secondary/60 shadow-none">
            <CardHeader className="p-0">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Decision Index
              </span>
            </CardHeader>
            <CardContent className="p-0 space-y-1">
              <p className="text-base font-bold text-foreground">
                {bestRoute?.score ? `${bestRoute.score} / 100` : "—"}
              </p>
              <p className="font-mono text-xs text-muted-foreground">
                Multi-objective evaluated score
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Environmental Footprint Comparison Banner */}
        {ecoSavings && (
          <div className="flex flex-col gap-4 rounded-xl border border-sidebar-border bg-secondary/30 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-foreground text-background">
                <Leaf className="size-4" strokeWidth={2} />
              </span>
              <div className="space-y-1">
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Corridor Carbon Analysis: ~{ecoSavings.savedKg} kg CO₂ Savings
                </h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Choosing surface rail ({ecoSavings.trainCo2} kg CO₂) over aviation ({ecoSavings.flightCo2} kg CO₂) eliminates ~{ecoSavings.savedKg} kg CO₂ on this corridor, achieving superior eco-efficiency.
                </p>
              </div>
            </div>
            <span className="self-start sm:self-auto rounded-md border border-sidebar-border bg-background px-3 py-1 font-mono text-[11px] font-bold text-foreground">
              Low Emission Option
            </span>
          </div>
        )}

        {/* AI Recommendation Card if present */}
        {recommendation && (
          <div>
            <RecommendationCard recommendation={recommendation} />
          </div>
        )}
      </Card>
    </section>
  );
}
