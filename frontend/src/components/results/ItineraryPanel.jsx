import { useState } from "react";
import { Link } from "react-router-dom";

import Button from "../common/Button";
import Loader from "../common/Loader";
import { travelerProfiles } from "../../data/indianCities";
import { useAuth } from "../../context/AuthContext";

function ItineraryPanel({ route, source, destination, initialProfile, initialNote, onGenerate, itinerary, loading }) {
  const [days, setDays] = useState(3);
  const [travelerProfile, setTravelerProfile] = useState(initialProfile || "peaceful");
  const [travelerNote, setTravelerNote] = useState(initialNote || "");
  const [checkedItems, setCheckedItems] = useState({});
  const [copied, setCopied] = useState(false);
  const [savePlanStatus, setSavePlanStatus] = useState(null);
  const { saveTrip, isAuthenticated } = useAuth();

  async function handleGenerate() {
    await onGenerate({
      source,
      destination,
      days: Number(days),
      interests: ["food", "culture", "walkable neighborhoods"],
      traveler_profile: travelerProfile,
      traveler_note: travelerNote,
      route,
    });
  }

  function toggleCheckItem(idx) {
    setCheckedItems((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  }

  function handleCopyItinerary() {
    if (!itinerary) return;
    let text = `RouteWise AI Itinerary: ${days} Days in ${destination}\n`;
    text += `Style: ${itinerary.style_label || travelerProfile}\n\n`;
    text += `Trip Summary: ${itinerary.summary}\n`;
    text += `Stay Recommendation: ${itinerary.stay_area}\n`;
    text += `Signature Foods: ${itinerary.signature_food}\n\n`;
    text += `DAY BY DAY PLAN:\n`;

    itinerary.itinerary.forEach((d) => {
      text += `\nDay ${d.day}: ${d.title}\n`;
      text += `- Morning: ${d.morning}\n`;
      text += `- Afternoon: ${d.afternoon}\n`;
      text += `- Evening: ${d.evening}\n`;
      text += `- Anchor: ${d.highlight}\n`;
      text += `- Food Tip: ${d.food_tip}\n`;
    });

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  function handlePrintItinerary() {
    window.print();
  }

  async function handleSaveFullPlan() {
    if (!itinerary) return;

    if (!isAuthenticated) {
      setSavePlanStatus("unauth");
      setTimeout(() => setSavePlanStatus(null), 3500);
      return;
    }

    try {
      await saveTrip({
        type: "itinerary",
        title: `${days}-Day ${destination} Plan (${itinerary.style_label || travelerProfile})`,
        destination,
        source,
        days,
        summary: itinerary.summary,
        stay_area: itinerary.stay_area,
        signature_food: itinerary.signature_food,
        route_provider: route?.provider,
        route_price: route?.price,
        itinerary_data: itinerary,
      });
      setSavePlanStatus("saved");
      setTimeout(() => setSavePlanStatus(null), 3000);
    } catch (e) {
      console.warn("Could not save full itinerary:", e);
      setSavePlanStatus("error");
      setTimeout(() => setSavePlanStatus(null), 3000);
    }
  }

  const packingList = itinerary?.packing_essentials || [];
  const packedCount = Object.values(checkedItems).filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Parameter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-sidebar-border">
        <span className="font-mono text-xs font-semibold text-muted-foreground">
          Itinerary Parameters ({destination}):
        </span>

        {/* Duration selector & Generate action */}
        <div className="flex items-center gap-3 self-start sm:self-auto shrink-0">
          <div className="flex items-center rounded-lg border border-sidebar-border bg-secondary/80 px-2.5 py-1.5 text-xs font-semibold text-foreground">
            <span className="mr-2 text-muted-foreground font-mono">Duration:</span>
            <input
              type="number"
              min="1"
              max="14"
              value={days}
              onChange={(event) => setDays(event.target.value)}
              className="w-8 bg-transparent text-center font-mono font-bold text-foreground outline-none text-xs"
            />
            <span className="text-muted-foreground font-mono">days</span>
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="rounded-lg bg-primary px-4 py-1.5 font-mono text-xs font-semibold text-primary-foreground shadow-xs transition hover:bg-primary/90 active:scale-95 disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Synthesizing Plan..." : "Generate Custom Plan"}
          </button>
        </div>
      </div>

      {/* Traveler Profile Selector */}
      <div className="mt-6">
        <label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-3">
          Select Travel Mood / Vibe Presets
        </label>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {travelerProfiles.map((profile) => {
            const active = travelerProfile === profile.value;
            return (
              <button
                key={profile.value}
                type="button"
                onClick={() => setTravelerProfile(profile.value)}
                className={`rounded-2xl border p-4 text-left transition duration-150 ${
                  active
                    ? "border-neutral-950 bg-neutral-950 text-white shadow-xs dark:border-white dark:bg-white dark:text-neutral-950"
                    : "border-neutral-200 bg-white/80 text-neutral-700 hover:border-neutral-400 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900/60 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:bg-neutral-900"
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-extrabold">{profile.label}</p>
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-white dark:bg-neutral-950" />}
                </div>
                <p
                  className={`mt-1.5 text-xs leading-relaxed font-medium ${
                    active ? "text-neutral-300 dark:text-neutral-600" : "text-neutral-500 dark:text-neutral-400"
                  }`}
                >
                  {profile.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Optional Custom Traveler Mood / Note */}
      <div className="mt-4">
        <label className="block text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5">
          Custom Mood / Traveler Note (Optional)
        </label>
        <textarea
          value={travelerNote}
          onChange={(event) => setTravelerNote(event.target.value)}
          rows={2}
          placeholder="e.g. Prefer quiet sunrise walks and local heritage thalis; or traveling with friends who love rooftop views and live acoustic music."
          className="w-full rounded-2xl border border-neutral-300 bg-white px-4 py-3 text-xs font-medium text-neutral-900 outline-none transition focus:border-neutral-950 focus:ring-2 focus:ring-neutral-200 placeholder-neutral-400 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder-neutral-600 dark:focus:border-white dark:focus:ring-neutral-800"
        />
      </div>

      {loading && (
        <div className="my-8">
          <Loader text="Synthesizing personalized day-by-day travel plan..." />
        </div>
      )}

      {/* Generated Itinerary Output */}
      {itinerary && (
        <div className="mt-8 space-y-6">
          {/* Header Action Bar: Save / Copy / Print */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200 bg-neutral-50/80 px-5 py-3 dark:border-neutral-800 dark:bg-neutral-900/60">
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-neutral-900 dark:bg-white" />
              <span className="text-xs font-black uppercase tracking-wider text-neutral-900 dark:text-neutral-100">
                Itinerary Ready &bull; {days} Days in {destination}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyItinerary}
                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs font-bold text-neutral-700 shadow-xs hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
              >
                <span>{copied ? "✓ Copied" : "📋 Copy Text"}</span>
              </button>

              <button
                type="button"
                onClick={handlePrintItinerary}
                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-1.5 text-xs font-bold text-neutral-700 shadow-xs hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
              >
                <span>🖨️ Print / PDF</span>
              </button>

              {savePlanStatus === "unauth" ? (
                <Link
                  to="/account"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-950 bg-neutral-950 px-3 py-1.5 text-xs font-bold text-white transition hover:opacity-90 dark:border-white dark:bg-white dark:text-neutral-950 cursor-pointer"
                  title="Sign in to save this trip"
                >
                  <span>Sign in to save this trip</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleSaveFullPlan}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    savePlanStatus === "saved"
                      ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950"
                      : savePlanStatus === "error"
                      ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                      : "border-neutral-950 bg-neutral-950 text-white hover:bg-neutral-800 dark:border-white dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
                  }`}
                >
                  <span>
                    {savePlanStatus === "saved"
                      ? "✓ Saved"
                      : savePlanStatus === "error"
                      ? "Could not save. Please try again."
                      : "Save Plan"}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Narrative & Tips */}
          <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
            <div className="rounded-2xl border border-neutral-200 bg-neutral-950 p-6 text-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
              <p className="text-[10px] uppercase font-bold tracking-[0.25em] text-neutral-400">Trip Narrative</p>
              <p className="mt-2 text-xs leading-relaxed text-neutral-200 font-medium">{itinerary.summary}</p>
              {itinerary.weather_hint && (
                <div className="mt-4 pt-4 border-t border-neutral-800 flex items-start gap-2 text-xs text-neutral-300 font-medium">
                  <span>🌤️</span>
                  <span>{itinerary.weather_hint}</span>
                </div>
              )}
            </div>

            <div className="grid gap-3">
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50/80 p-4 dark:border-neutral-800 dark:bg-neutral-900/60">
                <p className="text-[10px] uppercase font-bold tracking-wider text-neutral-500 dark:text-neutral-400">Stay Recommendation</p>
                <p className="mt-1 text-xs text-neutral-900 dark:text-neutral-100 font-semibold">{itinerary.stay_area}</p>
              </div>
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50/80 p-4 dark:border-neutral-800 dark:bg-neutral-900/60">
                <p className="text-[10px] uppercase font-bold tracking-wider text-neutral-500 dark:text-neutral-400">Signature Local Eats</p>
                <p className="mt-1 text-xs text-neutral-900 dark:text-neutral-100 font-semibold">{itinerary.signature_food}</p>
              </div>
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50/80 p-4 dark:border-neutral-800 dark:bg-neutral-900/60">
                <p className="text-[10px] uppercase font-bold tracking-wider text-neutral-500 dark:text-neutral-400">Mobility Tip</p>
                <p className="mt-1 text-xs text-neutral-900 dark:text-neutral-100 font-semibold">{itinerary.mobility_tip}</p>
              </div>
            </div>
          </div>

          {/* Packing Checklist & Local Advisory */}
          {packingList.length > 0 && (
            <div className="rounded-2xl border border-neutral-200 bg-neutral-50/60 p-5 dark:border-neutral-800 dark:bg-neutral-900/40">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm">🎒</span>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-800 dark:text-neutral-200">
                    Smart Packing Checklist for {destination}
                  </h4>
                </div>
                <span className="rounded-full bg-neutral-200 px-2.5 py-0.5 text-[10px] font-black text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200">
                  {packedCount} / {packingList.length} Packed
                </span>
              </div>

              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {packingList.map((item, idx) => {
                  const isChecked = Boolean(checkedItems[idx]);
                  return (
                    <label
                      key={idx}
                      className={`flex items-start gap-2.5 rounded-xl border p-2.5 text-xs font-medium cursor-pointer transition select-none ${
                        isChecked
                          ? "border-neutral-300 bg-neutral-100 text-neutral-400 line-through dark:border-neutral-700 dark:bg-neutral-800/80 dark:text-neutral-500"
                          : "border-neutral-200 bg-white text-neutral-800 hover:border-neutral-300 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleCheckItem(idx)}
                        className="mt-0.5 h-3.5 w-3.5 rounded border-neutral-300 accent-neutral-950 dark:accent-white"
                      />
                      <span className="leading-tight">{item}</span>
                    </label>
                  );
                })}
              </div>

              {itinerary.local_advisory && (
                <div className="mt-3.5 pt-3 border-t border-neutral-200/80 flex items-center gap-2 text-xs font-medium text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
                  <span className="font-bold text-neutral-900 dark:text-neutral-100">ℹ️ Advisory:</span>
                  <span>{itinerary.local_advisory}</span>
                </div>
              )}
            </div>
          )}

          {/* Day-by-Day Grid */}
          <div className="grid gap-4 lg:grid-cols-2 pt-2">
            {itinerary.itinerary.map((day) => (
              <article
                key={day.day}
                className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs transition hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900/60"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-md border border-neutral-200 bg-neutral-100 px-2.5 py-0.5 text-xs font-black text-neutral-900 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-100">
                    Day {day.day}
                  </span>
                  <span className="text-[11px] font-bold text-neutral-400 dark:text-neutral-500">
                    Paced for {itinerary.style_label || travelerProfile}
                  </span>
                </div>

                <h4 className="mt-3 text-base font-extrabold text-neutral-950 dark:text-neutral-50 leading-snug">
                  {day.title}
                </h4>

                <div className="mt-3 rounded-xl border border-neutral-100 bg-neutral-50 p-2.5 dark:border-neutral-800 dark:bg-neutral-900/80">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">Anchor Highlight</p>
                  <p className="mt-0.5 text-xs font-bold text-neutral-900 dark:text-neutral-100">{day.highlight}</p>
                </div>

                <div className="mt-3 space-y-2 text-xs text-neutral-600 dark:text-neutral-400 font-medium leading-relaxed">
                  <p><strong className="text-neutral-900 dark:text-neutral-100">Morning:</strong> {day.morning}</p>
                  <p><strong className="text-neutral-900 dark:text-neutral-100">Afternoon:</strong> {day.afternoon}</p>
                  <p><strong className="text-neutral-900 dark:text-neutral-100">Evening:</strong> {day.evening}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex flex-col gap-1.5 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                  <p><strong>Timing Tip:</strong> {day.best_time}</p>
                  <p><strong>Food Tip:</strong> {day.food_tip}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default ItineraryPanel;
