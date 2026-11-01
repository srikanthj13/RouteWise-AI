import { useState } from "react";
import CityAutocomplete from "./CityAutocomplete";

const defaultForm = {
  source: "Delhi",
  destination: "Jaipur",
  journey_date: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
  preference: "balanced"
};

const PREFERENCES = [
  { value: "balanced", label: "Balanced", hint: "Optimal time & cost" },
  { value: "cheap", label: "Affordable", hint: "Lowest fares first" },
  { value: "fast", label: "Fast", hint: "Quickest transit first" },
];

function SearchForm({ onSearch, loading, initialValues, compact = false }) {
  const [form, setForm] = useState(() => ({
    ...defaultForm,
    ...(initialValues || {})
  }));

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!form.source.trim() || !form.destination.trim()) return;
    const payload = {
      source: form.source.trim(),
      destination: form.destination.trim(),
      journey_date: form.journey_date,
      preference: form.preference
    };
    if (onSearch) {
      await onSearch(payload);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-3xl border border-neutral-200/60 bg-white/65 backdrop-blur-2xl transition-colors duration-300 dark:border-white/10 dark:bg-black/55 shadow-[0_30px_80px_rgba(0,0,0,0.06)] dark:shadow-[0_30px_90px_rgba(0,0,0,0.7)] ${
        compact
          ? "w-full max-w-4xl p-6 sm:p-8"
          : "w-full max-w-5xl 2xl:max-w-6xl p-8 sm:p-12 lg:p-16"
      } mx-auto`}
    >
      <div className={`flex flex-col ${compact ? "gap-6" : "gap-7 sm:gap-9"}`}>
        {/* 1. Source and Destination inputs */}
        <div className="grid gap-5 sm:grid-cols-2">
          <CityAutocomplete
            label="1. Source City"
            value={form.source}
            onChange={(value) => updateField("source", value)}
            placeholder="e.g. Delhi, Mumbai, Bengaluru"
          />
          <CityAutocomplete
            label="2. Destination City"
            value={form.destination}
            onChange={(value) => updateField("destination", value)}
            placeholder="e.g. Jaipur, Goa, Varanasi"
          />
        </div>

        {/* 2. Date input */}
        <div>
          <label className="block text-xs sm:text-sm font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-400 mb-2.5">
            3. Travel Date
          </label>
          <input
            type="date"
            value={form.journey_date}
            min={new Date().toISOString().slice(0, 10)}
            onChange={(event) => updateField("journey_date", event.target.value)}
            className="w-full rounded-2xl border border-neutral-300/80 bg-white/70 px-5 py-4 text-base font-semibold text-neutral-900 outline-none transition duration-150 focus:border-neutral-950 focus:ring-2 focus:ring-neutral-200 dark:border-neutral-800/80 dark:bg-neutral-900/60 dark:text-neutral-100 dark:focus:border-white dark:focus:ring-neutral-800 cursor-pointer backdrop-blur-md"
          />
        </div>

        {/* 3. Travel Preference: Balanced, Affordable, Fast */}
        <div>
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-400">
              4. Travel Preference
            </span>
            <span className="text-[11px] sm:text-xs font-medium text-neutral-400 dark:text-neutral-500">
              Select strategy
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {PREFERENCES.map((pref) => {
              const active = form.preference === pref.value;
              return (
                <button
                  key={pref.value}
                  type="button"
                  onClick={() => updateField("preference", pref.value)}
                  className={`rounded-2xl border p-4 sm:p-5 text-left transition-all duration-150 backdrop-blur-md cursor-pointer ${
                    active
                      ? "border-neutral-950 bg-neutral-950 text-white shadow-sm dark:border-white dark:bg-white dark:text-neutral-950"
                      : "border-neutral-200/70 bg-white/60 text-neutral-700 hover:border-neutral-400 hover:bg-white/80 dark:border-neutral-800/70 dark:bg-neutral-900/40 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:bg-neutral-900/60"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-base sm:text-lg font-extrabold tracking-tight">
                      {pref.label}
                    </span>
                    {active && (
                      <span className="h-2 w-2 rounded-full bg-white dark:bg-neutral-950" />
                    )}
                  </div>
                  <p
                    className={`mt-1 text-xs sm:text-sm leading-tight font-medium ${
                      active
                        ? "text-neutral-300 dark:text-neutral-600"
                        : "text-neutral-500 dark:text-neutral-400"
                    }`}
                  >
                    {pref.hint}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Search Action */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={loading || !form.source.trim() || !form.destination.trim()}
            className="w-full h-14 sm:h-16 rounded-2xl bg-neutral-950 text-white font-black text-base sm:text-lg tracking-wide shadow-lg transition-all duration-150 hover:bg-neutral-800 active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 flex items-center justify-center gap-3 cursor-pointer"
          >
            {loading ? (
              <>
                <svg className="h-5 w-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Searching Travel Intelligence...</span>
              </>
            ) : (
              <>
                <span>Search Routes</span>
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}

export default SearchForm;
