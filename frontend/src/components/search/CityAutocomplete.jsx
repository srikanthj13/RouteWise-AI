import { useMemo, useState } from "react";

import { indianCities } from "../../data/indianCities";

function CityAutocomplete({ label, value, onChange, placeholder, labelClassName = "", inputClassName = "" }) {
  const [focused, setFocused] = useState(false);

  const suggestions = useMemo(() => {
    const query = value.trim().toLowerCase();
    if (!query) {
      return indianCities.slice(0, 8);
    }

    return indianCities
      .filter((city) => city.toLowerCase().startsWith(query) || city.toLowerCase().includes(query))
      .slice(0, 8);
  }, [value]);

  return (
    <label className="relative block">
      <span className={`mb-2.5 block text-xs sm:text-sm font-bold uppercase tracking-wider text-neutral-600 dark:text-neutral-400 ${labelClassName}`}>
        {label}
      </span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 180)}
        placeholder={placeholder}
        className={`w-full rounded-2xl border border-neutral-300/80 bg-white/70 px-5 py-4 text-base font-semibold text-neutral-900 placeholder-neutral-400 outline-none transition duration-150 focus:border-neutral-950 focus:bg-white focus:ring-2 focus:ring-neutral-200 dark:border-neutral-800/80 dark:bg-neutral-900/60 dark:text-neutral-100 dark:placeholder-neutral-600 dark:focus:border-white dark:focus:bg-neutral-900 dark:focus:ring-neutral-800 backdrop-blur-md ${inputClassName}`}
      />
      {focused && suggestions.length > 0 && (
        <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-2xl border border-neutral-200 bg-white/95 backdrop-blur-xl shadow-2xl dark:border-neutral-800 dark:bg-neutral-950/95">
          {suggestions.map((city) => (
            <button
              key={city}
              type="button"
              onMouseDown={(event) => {
                event.preventDefault();
                onChange(city);
                setFocused(false);
              }}
              className="block w-full border-b border-neutral-100 px-5 py-3 text-left text-sm sm:text-base font-medium text-neutral-800 transition last:border-b-0 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-900"
            >
              {city}
            </button>
          ))}
        </div>
      )}
    </label>
  );
}

export default CityAutocomplete;
