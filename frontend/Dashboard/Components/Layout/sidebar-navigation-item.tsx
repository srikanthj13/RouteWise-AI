import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

import { useDashboardNavigation } from "../navigation";

export type NavigationItem = {
  href: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
  num?: string;
};

type SidebarNavigationItemProps = {
  item: NavigationItem;
  showLabel?: boolean;
  onNavigate?: () => void;
};

export function SidebarNavigationItem({
  item,
  showLabel = false,
  onNavigate,
}: SidebarNavigationItemProps) {
  const { activeSection, navigate } = useDashboardNavigation();
  const cleanHref = item.href.replace(/^[/#]+/, "");
  const active = activeSection === cleanHref;
  const Icon = item.icon;

  const className = cn(
    buttonVariants({
      variant: "ghost",
      size: showLabel ? "lg" : "icon-lg",
    }),
    "rounded-xl transition-all duration-150 cursor-pointer select-none",
    showLabel && "w-full justify-between px-3 py-2.5",
    active
      ? "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground font-semibold shadow-xs"
      : "text-muted-foreground hover:bg-secondary hover:text-foreground"
  );

  const handleNavigate = () => {
    navigate(item.href);
    onNavigate?.();
  };

  if (showLabel) {
    return (
      <button
        type="button"
        aria-current={active ? "page" : undefined}
        className={className}
        onClick={handleNavigate}
      >
        <span className="flex items-center gap-3">
          <Icon
            aria-hidden="true"
            className="size-5 shrink-0"
            strokeWidth={1.8}
          />
          <span className="text-xs font-semibold">{item.label}</span>
        </span>
        {item.num && (
          <span
            className={cn(
              "font-mono text-[10px] font-bold",
              active ? "text-primary-foreground/70" : "text-muted-foreground/60"
            )}
          >
            {item.num}
          </span>
        )}
      </button>
    );
  }

  return (
    <Tooltip>
      <TooltipTrigger
        type="button"
        aria-label={item.label}
        aria-current={active ? "page" : undefined}
        className={className}
        onClick={handleNavigate}
      >
        <Icon
          aria-hidden="true"
          className="size-5 shrink-0"
          strokeWidth={1.8}
        />
      </TooltipTrigger>
      <TooltipContent side="right">
        {item.label}
      </TooltipContent>
    </Tooltip>
  );
}
