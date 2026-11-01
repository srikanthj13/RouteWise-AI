const options = [
  { value: "balanced", label: "Balanced", desc: "Best mix of price and transit duration" },
  { value: "cheap", label: "Affordable", desc: "Lowest ticket cost prioritized" },
  { value: "fast", label: "Fast", desc: "Shortest door-to-door transit time" },
];

function PreferenceSelector({ value, onChange }) {
  return (
    <div>
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          Travel Preference
        </span>
        <span className="text-[10px] uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Optimization Strategy
        </span>
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {options.map((option) => {
          const active = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              className={`rounded-2xl border p-3.5 text-left transition-all duration-150 ${
                active
                  ? "border-neutral-900 bg-neutral-900 text-white shadow-sm dark:border-white dark:bg-white dark:text-neutral-950"
                  : "border-neutral-200 bg-white/70 text-neutral-700 hover:border-neutral-400 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900/60 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:bg-neutral-900"
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-extrabold tracking-tight">{option.label}</p>
                {active && (
                  <span className="h-1.5 w-1.5 rounded-full bg-white dark:bg-neutral-950" />
                )}
              </div>
              <p
                className={`mt-1 text-[11px] leading-snug ${
                  active
                    ? "text-neutral-300 dark:text-neutral-600 font-medium"
                    : "text-neutral-500 dark:text-neutral-400 font-medium"
                }`}
              >
                {option.desc}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default PreferenceSelector;
