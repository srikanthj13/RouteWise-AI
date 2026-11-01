import { useMemo, useState } from "react";
import { ArrowDownUp, Filter } from "lucide-react";

import { Card } from "@/components/ui/card";
import ResultCard from "@/components/results/ResultCard";

interface RoutesSectionProps {
  options: any[];
  bestRouteId?: string | number;
}

export function RoutesSection({
  options = [],
  bestRouteId,
}: RoutesSectionProps) {
  const [selectedMode, setSelectedMode] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("score");

  // Compute exact counts for mode tabs
  const modeCounts = useMemo(() => {
    const counts: Record<string, number> = {
      all: options.length,
      flight: 0,
      train: 0,
      bus: 0,
      multimodal: 0,
    };
    options.forEach((r) => {
      if (counts[r.mode] !== undefined) {
        counts[r.mode]++;
      }
    });
    return counts;
  }, [options]);

  // Filter & sort options
  const filteredRoutes = useMemo(() => {
    let list = [...options];

    if (selectedMode !== "all") {
      list = list.filter((r) => r.mode === selectedMode);
    }

    if (sortBy === "price") {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === "duration") {
      list.sort((a, b) => a.duration_minutes - b.duration_minutes);
    } else {
      list.sort((a, b) => (b.score || 0) - (a.score || 0));
    }

    return list;
  }, [options, selectedMode, sortBy]);

  const modeTabs = [
    { id: "all", label: "All Modes", count: modeCounts.all },
    { id: "flight", label: "Flights", count: modeCounts.flight },
    { id: "train", label: "Trains", count: modeCounts.train },
    { id: "bus", label: "Buses", count: modeCounts.bus },
    { id: "multimodal", label: "Smart Combo", count: modeCounts.multimodal },
  ];

  return (
    <section id="routes" className="scroll-mt-24 space-y-6">
      <Card className="border-sidebar-border bg-card p-6 shadow-xs space-y-5">
        {/* Filter & Sort Toolbar without Repeated Heading */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-sidebar-border">
          {/* Mode Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {modeTabs.map((tab) => {
              if (tab.id !== "all" && tab.count === 0) return null;
              const active = selectedMode === tab.id;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSelectedMode(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "border border-sidebar-border bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                      active
                        ? "bg-primary-foreground/20 text-primary-foreground"
                        : "bg-muted text-foreground"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <span className="flex items-center gap-1 font-mono text-xs text-muted-foreground">
              <ArrowDownUp className="size-3.5" />
              <span>Sort:</span>
            </span>
            <select
              aria-label="Sort routes"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-sidebar-border bg-secondary px-2.5 py-1.5 font-mono text-xs text-foreground outline-none transition cursor-pointer hover:bg-secondary/80 focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="score">Recommended Score</option>
              <option value="price">Lowest Fare (INR)</option>
              <option value="duration">Fastest Duration</option>
            </select>
          </div>
        </div>

        {/* Route Cards Container */}
        <div>
          {filteredRoutes.length === 0 ? (
            <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-sidebar-border bg-secondary/40 p-8 text-center">
              <Filter className="size-8 text-muted-foreground mb-2 opacity-50" />
              <p className="font-mono text-xs text-muted-foreground">
                No routes match the selected mode filter.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {filteredRoutes.map((route) => (
                <ResultCard
                  key={route.id}
                  route={route}
                  highlighted={route.id === bestRouteId}
                />
              ))}
            </div>
          )}
        </div>
      </Card>
    </section>
  );
}
