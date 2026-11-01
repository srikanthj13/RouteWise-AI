import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  num: string;
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  badge?: string;
  actions?: React.ReactNode;
  className?: string;
}

export function SectionHeader({
  num,
  title,
  subtitle,
  icon: Icon,
  badge,
  actions,
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 pb-5 border-b border-sidebar-border sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <span className="size-1.5 rounded-full bg-foreground" />
            <span>{num}</span>
          </span>
          {badge && (
            <span className="rounded-md border border-sidebar-border bg-secondary/80 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {badge}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2.5">
          {Icon && (
            <span className="grid size-7 place-items-center rounded-lg bg-secondary text-foreground">
              <Icon aria-hidden="true" className="size-4" strokeWidth={1.8} />
            </span>
          )}
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {title}
          </h2>
        </div>
        {subtitle && (
          <p className="text-xs font-medium text-muted-foreground max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}
