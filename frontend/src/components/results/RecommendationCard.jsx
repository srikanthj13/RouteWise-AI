import { formatCurrency } from "../../utils/formatCurrency";
import { formatDuration } from "../../utils/formatDuration";
import { handleExternalLinkClick } from "../../platform/externalLinks";

function RecommendationCard({ recommendation }) {
  if (!recommendation) return null;
  const { best_route: route, explanation, ranking_summary } = recommendation;

  return (
    <section className="rounded-3xl border border-neutral-200/90 bg-white/95 p-6 text-neutral-900 shadow-sm backdrop-blur-xl transition-colors duration-300 dark:border-neutral-800/90 dark:bg-neutral-950/95 dark:text-neutral-100 lg:p-8">
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.25em] text-neutral-500 dark:text-neutral-400">
            <span className="h-2 w-2 rounded-full bg-neutral-950 dark:bg-white" />
            <span>Recommended Route Advisory</span>
          </div>
          <h3 className="mt-1 text-2xl sm:text-3xl font-black tracking-tight text-neutral-950 dark:text-neutral-50">
            {route.mode.toUpperCase()} via {route.provider}
          </h3>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-2.5 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">Duration</p>
            <p className="text-sm font-black text-neutral-950 dark:text-neutral-50">{formatDuration(route.duration_minutes)}</p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-2.5 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">Price</p>
            <p className="text-sm font-black text-neutral-950 dark:text-neutral-50">{formatCurrency(route.price, route.currency)}</p>
          </div>
          <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-2.5 dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">Score</p>
            <p className="text-sm font-black text-neutral-950 dark:text-neutral-50">{route.score}</p>
          </div>
        </div>
      </div>

      <p className="max-w-3xl text-xs sm:text-sm leading-relaxed text-neutral-600 dark:text-neutral-300 font-medium">
        {explanation}
      </p>

      {ranking_summary && ranking_summary.length > 0 && (
        <div className="mt-5 grid gap-2 sm:grid-cols-3">
          {ranking_summary.map((line, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 text-xs font-semibold text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900/60 dark:text-neutral-300"
            >
              {line}
            </div>
          ))}
        </div>
      )}

      {route.booking_url && (
        <div className="mt-6 flex flex-wrap items-center gap-4 pt-4 border-t border-neutral-100 dark:border-neutral-800">
          <a
            href={route.booking_url}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => handleExternalLinkClick(e, route.booking_url)}
            className="inline-flex items-center justify-center rounded-xl bg-neutral-950 px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-neutral-800 active:scale-95 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
          >
            {route.booking_label || `Book on ${route.booking_source}`}
          </a>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium">
            Booking checkout takes place on {route.booking_source}. RouteWise AI directs you to trusted external providers.
          </p>
        </div>
      )}
    </section>
  );
}

export default RecommendationCard;
