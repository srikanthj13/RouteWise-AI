import { cn } from "@/lib/utils";

export function Logo({
  showName = false,
  compact = false,
}: {
  showName?: boolean;
  compact?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className={cn(
          "grid place-items-center rounded-lg bg-foreground text-background shadow-xs",
          compact ? "size-8" : "size-9"
        )}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={compact ? "size-4" : "size-5"}
        >
          <circle cx="12" cy="12" r="9" strokeWidth="1.6" opacity="0.4" />
          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" fill="currentColor" />
        </svg>
      </div>
      {showName && (
        <div className="flex items-center gap-1.5 font-sans">
          <span className="text-base font-extrabold tracking-tight text-foreground">
            RouteWise
          </span>
          <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] font-bold text-muted-foreground">
            AI
          </span>
        </div>
      )}
    </div>
  );
}
