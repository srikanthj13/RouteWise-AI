import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { formatCurrency } from "../../utils/formatCurrency";
import { useAuth } from "../../context/AuthContext";

const TIER_RATES = {
  budget: {
    label: "Budget Explorer",
    desc: "Hostels, regional thalis, shared transit & public cabs",
    stayPerRoom: 950,
    foodPerPerson: 420,
    localTransitPerDay: 220,
    sightseeingPerPerson: 250,
  },
  comfort: {
    label: "Comfort Standard",
    desc: "3-star hotels, boutique stays, cafes & app cabs",
    stayPerRoom: 2900,
    foodPerPerson: 980,
    localTransitPerDay: 700,
    sightseeingPerPerson: 400,
  },
  luxury: {
    label: "Luxury Heritage",
    desc: "5-star royal palaces, fine dining & chauffeur cabs",
    stayPerRoom: 8200,
    foodPerPerson: 2600,
    localTransitPerDay: 2100,
    sightseeingPerPerson: 850,
  },
};

function TripCostCalculator({ route, destination, initialDays = 3 }) {
  const [travelers, setTravelers] = useState(2);
  const [days, setDays] = useState(initialDays || 3);
  const [tier, setTier] = useState("comfort");
  const [saveBudgetStatus, setSaveBudgetStatus] = useState(null);
  const { saveTrip, isAuthenticated } = useAuth();

  const currentTier = TIER_RATES[tier] || TIER_RATES.comfort;

  // Cost Computations
  const calculations = useMemo(() => {
    const transitCost = Math.round((route?.price || 1500) * travelers);
    const roomsCount = Math.ceil(travelers / 2); // 2 people per hotel room
    const nights = Math.max(1, days - 1);
    const stayCost = Math.round(currentTier.stayPerRoom * roomsCount * nights);
    const foodCost = Math.round(currentTier.foodPerPerson * travelers * days);
    const localTransitCost = Math.round(currentTier.localTransitPerDay * days);
    const sightseeingCost = Math.round(currentTier.sightseeingPerPerson * travelers * days);

    const totalCost = transitCost + stayCost + foodCost + localTransitCost + sightseeingCost;
    const perPersonCost = Math.round(totalCost / Math.max(1, travelers));

    return {
      transitCost,
      stayCost,
      foodCost,
      localTransitCost,
      sightseeingCost,
      totalCost,
      perPersonCost,
      roomsCount,
      nights,
    };
  }, [route, travelers, days, currentTier]);

  // Percentage breakdown for visualization bar
  const total = calculations.totalCost || 1;
  const transitPct = Math.round((calculations.transitCost / total) * 100);
  const stayPct = Math.round((calculations.stayCost / total) * 100);
  const foodPct = Math.round((calculations.foodCost / total) * 100);
  const localPct = Math.round((calculations.localTransitCost / total) * 100);
  const sightPct = Math.max(0, 100 - (transitPct + stayPct + foodPct + localPct));

  async function handleSaveBudget() {
    if (!isAuthenticated) {
      setSaveBudgetStatus("unauth");
      setTimeout(() => setSaveBudgetStatus(null), 3500);
      return;
    }

    try {
      await saveTrip({
        type: "budget",
        title: `${days}-Day ${destination} Trip Budget (${currentTier.label})`,
        destination,
        days,
        travelers,
        tier: currentTier.label,
        total_cost: calculations.totalCost,
        per_person: calculations.perPersonCost,
        breakdown: {
          transit: calculations.transitCost,
          stay: calculations.stayCost,
          food: calculations.foodCost,
          localTransit: calculations.localTransitCost,
          sightseeing: calculations.sightseeingCost,
        },
      });
      setSaveBudgetStatus("saved");
      setTimeout(() => setSaveBudgetStatus(null), 3000);
    } catch (e) {
      console.warn("Could not save budget:", e);
      setSaveBudgetStatus("error");
      setTimeout(() => setSaveBudgetStatus(null), 3000);
    }
  }

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="flex items-center justify-between pb-4 border-b border-sidebar-border">
        <span className="font-mono text-xs font-semibold text-muted-foreground">
          Trip Expenditure Parameters ({destination}):
        </span>

        {/* Save budget button */}
        {saveBudgetStatus === "unauth" ? (
          <Link
            to="/account"
            className="inline-flex items-center gap-1.5 rounded-lg border border-primary bg-primary px-3 py-1.5 font-mono text-xs font-semibold text-primary-foreground transition hover:opacity-90 shadow-xs cursor-pointer"
            title="Sign in to save this trip"
          >
            <span>Sign in to save this trip</span>
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleSaveBudget}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer shadow-xs ${
              saveBudgetStatus === "saved"
                ? "border-primary bg-primary text-primary-foreground"
                : saveBudgetStatus === "error"
                ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                : "border-sidebar-border bg-secondary/80 text-foreground hover:bg-secondary"
            }`}
          >
            {saveBudgetStatus === "saved" ? (
              <span>✓ Budget Saved</span>
            ) : saveBudgetStatus === "error" ? (
              <span>Could not save. Please try again.</span>
            ) : (
              <>
                <svg className="h-3.5 w-3.5 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
                <span>Save Budget</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Interactive Controls Bar */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3 bg-neutral-50/80 p-4 rounded-2xl border border-neutral-200/80 dark:bg-neutral-900/60 dark:border-neutral-800">
        {/* Travelers Stepper */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5">
            Travelers
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTravelers((prev) => Math.max(1, prev - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 bg-white font-black text-neutral-800 hover:bg-neutral-100 transition shadow-xs active:scale-95 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
            >
              -
            </button>
            <div className="flex-1 rounded-xl border border-neutral-200 bg-white py-1.5 text-center text-sm font-black text-neutral-950 shadow-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-50">
              {travelers} {travelers === 1 ? "Person" : "Travelers"}
            </div>
            <button
              type="button"
              onClick={() => setTravelers((prev) => Math.min(10, prev + 1))}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 bg-white font-black text-neutral-800 hover:bg-neutral-100 transition shadow-xs active:scale-95 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
            >
              +
            </button>
          </div>
        </div>

        {/* Days Stepper */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5">
            Trip Duration
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDays((prev) => Math.max(1, prev - 1))}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 bg-white font-black text-neutral-800 hover:bg-neutral-100 transition shadow-xs active:scale-95 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
            >
              -
            </button>
            <div className="flex-1 rounded-xl border border-neutral-200 bg-white py-1.5 text-center text-sm font-black text-neutral-950 shadow-xs dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-50">
              {days} Days ({calculations.nights} Nights)
            </div>
            <button
              type="button"
              onClick={() => setDays((prev) => Math.min(14, prev + 1))}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-neutral-200 bg-white font-black text-neutral-800 hover:bg-neutral-100 transition shadow-xs active:scale-95 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100"
            >
              +
            </button>
          </div>
        </div>

        {/* Tier Preset Selector */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5">
            Expense Tier
          </label>
          <div className="flex rounded-xl bg-neutral-200/70 p-1 dark:bg-neutral-800">
            {[
              { id: "budget", label: "Budget" },
              { id: "comfort", label: "Comfort" },
              { id: "luxury", label: "Luxury" },
            ].map((t) => {
              const active = tier === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTier(t.id)}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-black transition ${
                    active
                      ? "bg-white text-neutral-950 shadow-xs dark:bg-neutral-950 dark:text-neutral-50"
                      : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Big Total Spend Cards Banner */}
      <div className="mt-6 rounded-2xl bg-neutral-950 p-6 text-white shadow-md dark:bg-neutral-900 dark:border dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-md border border-neutral-700 bg-neutral-800 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-neutral-200">
              {currentTier.label}
            </span>
            <span className="text-xs text-neutral-400 font-medium">All-inclusive projection</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl sm:text-4xl font-black tracking-tight text-white">
              {formatCurrency(calculations.totalCost, "INR")}
            </span>
            <span className="text-xs font-bold text-neutral-400">Total estimated trip spend</span>
          </div>
          <p className="mt-1 text-xs text-neutral-400 font-medium">{currentTier.desc}</p>
        </div>

        <div className="self-start sm:self-auto rounded-2xl bg-neutral-900/90 p-4 border border-neutral-800 text-right dark:bg-neutral-950">
          <p className="text-[10px] uppercase font-bold tracking-wider text-neutral-400">Per Person Cost</p>
          <p className="text-2xl font-black text-white mt-0.5">
            {formatCurrency(calculations.perPersonCost, "INR")}
          </p>
          <p className="text-[11px] text-neutral-400 font-medium mt-0.5">
            Based on {travelers} traveler{travelers === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      {/* Visual Cost Allocation Segmented Bar */}
      <div className="mt-6 space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-neutral-600 dark:text-neutral-400">
          <span>Cost Allocation Ratio</span>
          <span>100% of Trip Budget</span>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-neutral-100 flex shadow-inner border border-neutral-200 dark:bg-neutral-800 dark:border-neutral-700">
          <div style={{ width: `${transitPct}%` }} className="bg-neutral-950 dark:bg-white transition-all duration-300" title={`Transit: ${transitPct}%`} />
          <div style={{ width: `${stayPct}%` }} className="bg-neutral-700 dark:bg-neutral-300 transition-all duration-300" title={`Stay: ${stayPct}%`} />
          <div style={{ width: `${foodPct}%` }} className="bg-neutral-500 dark:bg-neutral-400 transition-all duration-300" title={`Food: ${foodPct}%`} />
          <div style={{ width: `${localPct}%` }} className="bg-neutral-400 dark:bg-neutral-500 transition-all duration-300" title={`Local Commute: ${localPct}%`} />
          <div style={{ width: `${sightPct}%` }} className="bg-neutral-300 dark:bg-neutral-600 transition-all duration-300" title={`Sightseeing: ${sightPct}%`} />
        </div>
      </div>

      {/* Itemized 5-Category Breakdown Grid */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {/* Transit */}
        <div className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-4 dark:border-neutral-800 dark:bg-neutral-900/60">
          <div className="flex items-center gap-1.5 text-neutral-800 dark:text-neutral-200">
            <span className="text-sm">🎫</span>
            <span className="text-[11px] font-bold uppercase tracking-wider">Transit Tickets</span>
          </div>
          <p className="mt-2 text-lg font-black text-neutral-950 dark:text-neutral-50">
            {formatCurrency(calculations.transitCost, "INR")}
          </p>
          <p className="mt-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400 leading-tight">
            {route?.provider ? `${route.provider}` : "Estimated Fare"} × {travelers}
          </p>
        </div>

        {/* Accommodation */}
        <div className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-4 dark:border-neutral-800 dark:bg-neutral-900/60">
          <div className="flex items-center gap-1.5 text-neutral-800 dark:text-neutral-200">
            <span className="text-sm">🏨</span>
            <span className="text-[11px] font-bold uppercase tracking-wider">Accommodation</span>
          </div>
          <p className="mt-2 text-lg font-black text-neutral-950 dark:text-neutral-50">
            {formatCurrency(calculations.stayCost, "INR")}
          </p>
          <p className="mt-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400 leading-tight">
            {calculations.roomsCount} room{calculations.roomsCount > 1 ? "s" : ""} × {calculations.nights} nights
          </p>
        </div>

        {/* Food */}
        <div className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-4 dark:border-neutral-800 dark:bg-neutral-900/60">
          <div className="flex items-center gap-1.5 text-neutral-800 dark:text-neutral-200">
            <span className="text-sm">🍛</span>
            <span className="text-[11px] font-bold uppercase tracking-wider">Food & Dining</span>
          </div>
          <p className="mt-2 text-lg font-black text-neutral-950 dark:text-neutral-50">
            {formatCurrency(calculations.foodCost, "INR")}
          </p>
          <p className="mt-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400 leading-tight">
            ~{formatCurrency(currentTier.foodPerPerson, "INR")}/day × {travelers}
          </p>
        </div>

        {/* Local Transport */}
        <div className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-4 dark:border-neutral-800 dark:bg-neutral-900/60">
          <div className="flex items-center gap-1.5 text-neutral-800 dark:text-neutral-200">
            <span className="text-sm">🚖</span>
            <span className="text-[11px] font-bold uppercase tracking-wider">Local Commute</span>
          </div>
          <p className="mt-2 text-lg font-black text-neutral-950 dark:text-neutral-50">
            {formatCurrency(calculations.localTransitCost, "INR")}
          </p>
          <p className="mt-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400 leading-tight">
            Cabs & autos across {days} days
          </p>
        </div>

        {/* Sightseeing */}
        <div className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-4 dark:border-neutral-800 dark:bg-neutral-900/60">
          <div className="flex items-center gap-1.5 text-neutral-800 dark:text-neutral-200">
            <span className="text-sm">🎟️</span>
            <span className="text-[11px] font-bold uppercase tracking-wider">Attractions</span>
          </div>
          <p className="mt-2 text-lg font-black text-neutral-950 dark:text-neutral-50">
            {formatCurrency(calculations.sightseeingCost, "INR")}
          </p>
          <p className="mt-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400 leading-tight">
            Monuments & entry passes
          </p>
        </div>
      </div>

      {/* Smart Budget Tip */}
      <div className="mt-4 rounded-xl bg-neutral-50 px-4 py-2.5 border border-neutral-200/80 flex items-center gap-2 text-xs font-semibold text-neutral-600 dark:bg-neutral-900 dark:border-neutral-800 dark:text-neutral-400">
        <span className="font-bold text-neutral-900 dark:text-neutral-100">💡 Financial Tip:</span>
        <span>
          {travelers > 1
            ? `Sharing hotel rooms across ${travelers} travelers cuts per-person accommodation expenses by ~50%.`
            : "Booking hotel stays 2 weeks in advance saves up to 25% on central accommodations."}
        </span>
      </div>
    </div>
  );
}

export default TripCostCalculator;
