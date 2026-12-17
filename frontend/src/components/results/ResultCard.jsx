import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { formatCurrency } from "../../utils/formatCurrency";
import { formatDuration } from "../../utils/formatDuration";
import { handleExternalLinkClick } from "../../platform/externalLinks";

function formatTime(dateTimeStr) {
  if (!dateTimeStr) return "";
  const dt = new Date(dateTimeStr);
  return dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: true });
}

function formatDate(dateTimeStr) {
  if (!dateTimeStr) return "";
  const dt = new Date(dateTimeStr);
  return dt.toLocaleDateString([], { month: "short", day: "numeric" });
}

const modeIcons = {
  flight: (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
    </svg>
  ),
  train: (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-2m-4-1v8m0 0l3-3m-3 3L9 8m-5 5h16" />
    </svg>
  ),
  bus: (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
    </svg>
  ),
  multimodal: (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
    </svg>
  ),
};

function ResultCard({ route, highlighted = false }) {
  const icon = modeIcons[route.mode] || modeIcons.flight;
  const { saveTrip, isAuthenticated } = useAuth();
  const [saveStatus, setSaveStatus] = useState(null);

  async function handleSaveRoute() {
    if (!isAuthenticated) {
      setSaveStatus("unauth");
      setTimeout(() => setSaveStatus(null), 3500);
      return;
    }

    try {
      await saveTrip({
        type: "route",
        title: `${route.source} to ${route.destination} via ${route.provider}`,
        mode: route.mode,
        provider: route.provider,
        price: route.price,
        duration_minutes: route.duration_minutes,
        source: route.source,
        destination: route.destination,
        booking_url: route.booking_url,
      });
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus(null), 2500);
    } catch (e) {
      console.warn("Could not save trip:", e);
      setSaveStatus("error");
      setTimeout(() => setSaveStatus(null), 3000);
    }
  }

  return (
    <article
      className={`relative overflow-hidden rounded-3xl border p-6 transition-all duration-200 ${
        highlighted
          ? "border-neutral-900 bg-white ring-1 ring-neutral-900/10 dark:border-neutral-200 dark:bg-neutral-900/90 dark:ring-white/20 shadow-md"
          : "border-neutral-200 bg-white hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-950/80 dark:hover:border-neutral-700 shadow-sm"
      }`}
    >
      {highlighted && (
        <div className="absolute left-0 top-0 h-full w-[4px] bg-neutral-950 dark:bg-white" />
      )}

      {/* Header section */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-neutral-200 bg-neutral-50 text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100 shadow-sm">
            {icon}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-base font-extrabold tracking-tight text-neutral-950 dark:text-neutral-50">
                {route.provider}
              </h4>
              {route.train_number && (
                <span className="rounded-md border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[11px] font-bold text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
                  No: {route.train_number}
                </span>
              )}
              {route.bus_number && (
                <span className="rounded-md border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[11px] font-bold text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
                  Bus: {route.bus_number}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
              {route.mode}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {route.co2_kg && (
            <div
              className="flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs font-bold text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300"
              title={`Estimated footprint: ${route.co2_kg} kg CO2`}
            >
              <span>🌱</span>
              <span>{route.co2_kg} kg CO₂</span>
              {route.eco_badge && (
                <span className="hidden sm:inline text-[10px] text-neutral-400 dark:text-neutral-500 border-l border-neutral-200 dark:border-neutral-700 pl-1.5 ml-0.5">
                  {route.eco_badge}
                </span>
              )}
            </div>
          )}
          <div className="rounded-full bg-neutral-950 px-3 py-1 text-xs font-black text-white dark:bg-white dark:text-neutral-950 tracking-wide shadow-sm">
            Score {route.score}
          </div>
        </div>
      </div>

      {/* Timeline Section */}
      <div className="my-5 rounded-2xl border border-neutral-100 bg-neutral-50/70 p-4 dark:border-neutral-800/80 dark:bg-neutral-900/50">
        <div className="grid gap-4 sm:grid-cols-[1.2fr_1.6fr_1.2fr] items-center text-center sm:text-left">
          {/* Departure */}
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
              Departure
            </span>
            <p className="mt-1 text-xl font-black text-neutral-950 dark:text-neutral-50 tracking-tight">
              {formatTime(route.departure_time)}
            </p>
            <p className="text-xs font-bold text-neutral-500 dark:text-neutral-400 mt-0.5">
              {formatDate(route.departure_time)}
            </p>
            <p className="mt-1 text-xs font-medium text-neutral-600 dark:text-neutral-400 truncate" title={route.departure_point || route.source}>
              {route.departure_point || route.source}
            </p>
          </div>

          {/* Graphical Timeline Bar */}
          <div className="flex flex-col items-center justify-center px-2">
            <span className="text-[11px] font-bold text-neutral-600 dark:text-neutral-400 bg-white dark:bg-neutral-800 px-2.5 py-0.5 rounded-full border border-neutral-200 dark:border-neutral-700 mb-2 shadow-2xs">
              {formatDuration(route.duration_minutes)}
            </span>
            <div className="relative w-full flex items-center justify-center">
              <div className="absolute left-0 right-0 h-[1.5px] bg-neutral-200 dark:bg-neutral-700" />
              <div className="z-10 flex h-6 w-6 items-center justify-center rounded-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 text-xs">
                {icon}
              </div>
            </div>
            <span className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 mt-2">
              {route.stops === 0 ? "Non-stop" : `${route.stops} stop${route.stops > 1 ? "s" : ""}`}
            </span>
          </div>

          {/* Arrival */}
          <div className="sm:text-right">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
              Arrival
            </span>
            <p className="mt-1 text-xl font-black text-neutral-950 dark:text-neutral-50 tracking-tight">
              {formatTime(route.arrival_time)}
            </p>
            <p className="text-xs font-bold text-neutral-500 dark:text-neutral-400 mt-0.5">
              {formatDate(route.arrival_time)}
            </p>
            <p className="mt-1 text-xs font-medium text-neutral-600 dark:text-neutral-400 truncate" title={route.arrival_point || route.destination}>
              {route.arrival_point || route.destination}
            </p>
          </div>
        </div>
      </div>

      {/* Multimodal details if route contains connection segments */}
      {route.multimodal && route.segments?.length > 0 && (
        <div className="mt-4 rounded-2xl border border-neutral-200/80 bg-neutral-50/60 p-4 dark:border-neutral-800 dark:bg-neutral-900/60">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
            <span>Transfer Segments ({route.segments.length})</span>
          </p>
          <div className="relative border-l border-neutral-300 dark:border-neutral-700 pl-4 ml-2 space-y-4 my-1">
            {route.segments.map((segment, index) => (
              <div key={`${segment.provider}-${index}`} className="relative">
                <div className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-neutral-900 dark:bg-white border-2 border-white dark:border-neutral-950" />
                <div className="rounded-xl border border-neutral-200/90 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-900 shadow-2xs">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="inline-flex items-center rounded-md border border-neutral-200 px-1.5 py-0.5 text-[9px] font-black uppercase text-neutral-600 dark:border-neutral-700 dark:text-neutral-300 mb-1">
                        {segment.mode}
                      </span>
                      <h5 className="text-xs font-bold text-neutral-950 dark:text-neutral-50">{segment.provider}</h5>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                        {segment.source} → {segment.destination}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-black text-neutral-900 dark:text-neutral-100">
                        {formatCurrency(segment.price)}
                      </span>
                      <p className="text-[10px] text-neutral-400 dark:text-neutral-500">
                        {formatDuration(segment.duration_minutes)}
                      </p>
                    </div>
                  </div>
                  {segment.booking_url && (
                    <a
                      href={segment.booking_url}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => handleExternalLinkClick(e, segment.booking_url)}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-neutral-700 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white underline-offset-4 hover:underline"
                    >
                      Book segment on {segment.booking_source}
                      <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tags and price row */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-neutral-100 pt-4 dark:border-neutral-800">
        {route.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {route.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-neutral-200/90 bg-neutral-50 px-2.5 py-0.5 text-[11px] font-bold text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center gap-3.5 ml-auto">
          <div className="text-right">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
              Total Fare
            </span>
            <p className="text-2xl font-black tracking-tight text-neutral-950 dark:text-neutral-50 leading-tight">
              {formatCurrency(route.price, route.currency)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {saveStatus === "unauth" ? (
              <Link
                to="/account"
                className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950 px-3 py-2 text-xs font-bold transition hover:opacity-90 cursor-pointer"
                title="Sign in to save this trip"
              >
                <span>Sign in to save this trip</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleSaveRoute}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  saveStatus === "saved"
                    ? "border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950"
                    : saveStatus === "error"
                    ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                    : "border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 cursor-pointer"
                }`}
                title="Save this route to your saved trips"
              >
                <span>
                  {saveStatus === "saved"
                    ? "✓ Saved"
                    : saveStatus === "error"
                    ? "Could not save. Please try again."
                    : "Save"}
                </span>
              </button>
            )}

            {route.booking_url && (
              <a
                href={route.booking_url}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => handleExternalLinkClick(e, route.booking_url)}
                className="inline-flex items-center justify-center rounded-xl bg-neutral-950 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-neutral-800 active:scale-95 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
              >
                {route.booking_label || `Book on ${route.booking_source}`}
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 rounded-xl border border-neutral-100 bg-neutral-50/60 p-2.5 text-[11px] font-medium leading-relaxed text-neutral-500 dark:border-neutral-800/60 dark:bg-neutral-900/40 dark:text-neutral-400">
        <strong className="font-bold text-neutral-700 dark:text-neutral-300 mr-1 uppercase text-[10px] tracking-wider">
          Notice:
        </strong>
        {route.purchase_notice || "Fare and schedule are estimated. Final terms apply on external booking portal."}
      </div>
    </article>
  );
}

export default ResultCard;
