import { formatCurrency } from "../../utils/formatCurrency";
import { formatDuration } from "../../utils/formatDuration";
import { handleExternalLinkClick } from "../../platform/externalLinks";

function ComparisonTable({ options = [] }) {
  if (!options || options.length === 0) {
    return (
      <div className="rounded-2xl border border-neutral-200 p-8 text-center text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
        No routes available to compare in matrix.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-colors duration-300 dark:border-neutral-800 dark:bg-neutral-950 shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-xs font-sans">
          <thead className="border-b border-neutral-200 bg-neutral-950 text-white dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-100">
            <tr>
              <th className="px-5 py-3.5 font-bold uppercase tracking-wider text-[10px] text-neutral-300 dark:text-neutral-400">Mode</th>
              <th className="px-5 py-3.5 font-bold uppercase tracking-wider text-[10px] text-neutral-300 dark:text-neutral-400">Provider & Details</th>
              <th className="px-5 py-3.5 font-bold uppercase tracking-wider text-[10px] text-neutral-300 dark:text-neutral-400">Est. Cost</th>
              <th className="px-5 py-3.5 font-bold uppercase tracking-wider text-[10px] text-neutral-300 dark:text-neutral-400">Duration</th>
              <th className="px-5 py-3.5 font-bold uppercase tracking-wider text-[10px] text-neutral-300 dark:text-neutral-400">Stops</th>
              <th className="px-5 py-3.5 font-bold uppercase tracking-wider text-[10px] text-neutral-300 dark:text-neutral-400">CO₂ (kg)</th>
              <th className="px-5 py-3.5 font-bold uppercase tracking-wider text-[10px] text-neutral-300 dark:text-neutral-400">Score</th>
              <th className="px-5 py-3.5 font-bold uppercase tracking-wider text-[10px] text-neutral-300 dark:text-neutral-400 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-850">
            {options.map((route) => (
              <tr
                key={route.id}
                className="transition-colors hover:bg-neutral-50/80 dark:hover:bg-neutral-900/60"
              >
                <td className="px-5 py-4 font-extrabold capitalize text-neutral-900 dark:text-neutral-100">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-[10px] font-black uppercase text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
                    {route.mode}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <p className="font-bold text-neutral-950 dark:text-neutral-50">{route.provider}</p>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    {route.source} &rarr; {route.destination}
                  </p>
                </td>
                <td className="px-5 py-4 font-extrabold text-neutral-900 dark:text-neutral-100">
                  {formatCurrency(route.price, route.currency)}
                </td>
                <td className="px-5 py-4 font-medium text-neutral-700 dark:text-neutral-300">
                  {formatDuration(route.duration_minutes)}
                </td>
                <td className="px-5 py-4 text-neutral-600 dark:text-neutral-400 font-medium">
                  {route.stops === 0 ? "Non-stop" : `${route.stops} stop${route.stops > 1 ? "s" : ""}`}
                </td>
                <td className="px-5 py-4 text-neutral-600 dark:text-neutral-400 font-medium">
                  {route.co2_kg ? `${route.co2_kg} kg` : "—"}
                </td>
                <td className="px-5 py-4">
                  <span className="inline-block rounded-md bg-neutral-950 px-2 py-0.5 text-[11px] font-black text-white dark:bg-white dark:text-neutral-950">
                    {route.score}
                  </span>
                </td>
                <td className="px-5 py-4 text-right">
                  {route.booking_url ? (
                    <a
                      href={route.booking_url}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => handleExternalLinkClick(e, route.booking_url)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-neutral-900 underline-offset-4 hover:underline dark:text-neutral-100"
                    >
                      <span>{route.booking_source || "Book"}</span>
                      <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </a>
                  ) : (
                    <span className="text-neutral-400">N/A</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ComparisonTable;
