import { useMemo, useState } from "react";
import { getCulinaryGuide } from "../../data/culinaryData";

function CulinaryCompass({ source, destination }) {
  const [activeTab, setActiveTab] = useState("all"); // "all" | "station" | "dhaba" | "local"
  const [copiedTrail, setCopiedTrail] = useState(false);

  const guide = useMemo(() => {
    return getCulinaryGuide(source, destination);
  }, [source, destination]);

  const filteredStops = useMemo(() => {
    if (!guide?.stops) return [];
    if (activeTab === "all") return guide.stops;
    return guide.stops.filter((s) => s.type === activeTab);
  }, [guide, activeTab]);

  function handleCopyFoodTrail() {
    if (!guide?.stops) return;
    const text = `RouteWise Food Trail: ${source} to ${destination}\n${guide.corridorName}\n\n` +
      guide.stops
        .map((s, i) => `${i + 1}. ${s.icon} ${s.signatureDish} @ ${s.name} (${s.location})\n   Price: ${s.priceRange} | Hours: ${s.timing}\n   Highlight: ${s.highlight}`)
        .join("\n\n") +
      `\n\nPlan your journey on RouteWise AI`;

    navigator.clipboard.writeText(text).then(() => {
      setCopiedTrail(true);
      setTimeout(() => setCopiedTrail(false), 2500);
    });
  }

  if (!guide || !guide.stops || guide.stops.length === 0) return null;

  return (
    <div className="space-y-6">
      {/* Corridor Bar & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-sidebar-border">
        <div className="inline-flex items-center gap-2 font-mono text-xs font-bold text-foreground">
          <span className="flex h-5 w-5 items-center justify-center rounded-md border border-sidebar-border bg-secondary text-[10px]">
            📍
          </span>
          <span>{guide.corridorName}</span>
        </div>

        {/* Copy Food Trail Action */}
        <button
          type="button"
          onClick={handleCopyFoodTrail}
          className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-lg border border-sidebar-border bg-secondary/80 px-3 py-1.5 font-mono text-xs font-semibold text-foreground transition hover:bg-secondary cursor-pointer shadow-xs"
        >
          <span>{copiedTrail ? "✓ Food Trail Copied" : "📋 Copy Food Trail"}</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { id: "all", label: "All Pitstops", icon: "✨" },
          { id: "station", label: "Station Platform Classics", icon: "🚂" },
          { id: "dhaba", label: "Highway Dhabas", icon: "🛣️" },
          { id: "local", label: "Arrival Specialties", icon: "🍛" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer ${
              activeTab === tab.id
                ? "bg-primary text-primary-foreground shadow-xs"
                : "border border-sidebar-border bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Stops Grid */}
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredStops.map((stop) => {
          const isDhaba = stop.type === "dhaba";
          const isStation = stop.type === "station";

          return (
            <div
              key={stop.id}
              className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs transition hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-950 dark:hover:border-neutral-700"
            >
              <div>
                {/* Top Badge & Type */}
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-neutral-800 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200">
                    {isDhaba ? "Highway Dhaba" : isStation ? "Station Platform" : "Arrival Specialty"}
                  </span>
                  <div className="flex items-center gap-1 text-[11px] font-bold text-neutral-400 dark:text-neutral-500">
                    <span>{stop.timing}</span>
                  </div>
                </div>

                {/* Title & Signature Dish */}
                <div className="mt-3.5 flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 text-xl dark:border-neutral-800 dark:bg-neutral-900">
                    {stop.icon}
                  </span>
                  <div>
                    <h4 className="text-sm font-black text-neutral-950 dark:text-neutral-50 leading-snug">
                      {stop.name}
                    </h4>
                    <p className="text-xs font-extrabold text-neutral-700 dark:text-neutral-300 mt-0.5">
                      {stop.signatureDish}
                    </p>
                  </div>
                </div>

                {/* Location & Highlight */}
                <p className="mt-3 text-[11px] font-medium text-neutral-600 dark:text-neutral-400 leading-relaxed">
                  {stop.highlight}
                </p>
              </div>

              {/* Bottom Meta Bar */}
              <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between text-xs font-bold">
                <span className="text-neutral-900 bg-neutral-50 px-2.5 py-1 rounded-lg border border-neutral-200 dark:text-neutral-100 dark:bg-neutral-900 dark:border-neutral-800">
                  {stop.priceRange}
                </span>
                <span className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500">
                  {stop.recommendedFor}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Foodie Tip Footer */}
      <div className="mt-6 rounded-2xl bg-neutral-50 border border-neutral-200 p-4 flex items-center justify-between gap-4 dark:bg-neutral-900 dark:border-neutral-800">
        <div className="flex items-center gap-3">
          <span className="text-lg">🍵</span>
          <p className="text-xs font-bold text-neutral-800 dark:text-neutral-200">
            <strong>Transit Food Tip:</strong> Look for freshly poured clay-cup kulhad chai and hot vadas/kachoris right when trains pull onto station platforms!
          </p>
        </div>
      </div>
    </div>
  );
}

export default CulinaryCompass;
