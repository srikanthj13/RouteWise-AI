import { type ReactNode } from "react";

import { TooltipProvider } from "@/components/ui/tooltip";

import { AppSidebar } from "./app-sidebar";
import { TopNavbar } from "./top-navbar";

type DashboardShellProps = {
  children: ReactNode;
  onOpenDossier?: () => void;
  onBookmarkTrip?: () => void;
  isTripSaved?: boolean;
  hasTrip?: boolean;
  justSaved?: boolean;
  saveStatus?: string | null;
};

export function DashboardShell({
  children,
  onOpenDossier,
  onBookmarkTrip,
  isTripSaved,
  hasTrip,
  justSaved,
  saveStatus,
}: DashboardShellProps) {
  return (
    <TooltipProvider>
      <div className="gridline-dashboard relative h-[calc(100vh-8.5rem)] min-h-[620px] max-h-[960px] w-full overflow-hidden rounded-2xl md:rounded-3xl border border-sidebar-border bg-sidebar/95 text-foreground shadow-[0_20px_50px_rgba(0,0,0,0.06)] dark:shadow-[0_25px_70px_rgba(0,0,0,0.65)] transition-colors duration-200 backdrop-blur-xl">
        <AppSidebar
          onExportDossier={onOpenDossier}
          onBookmarkTrip={onBookmarkTrip}
          isTripSaved={isTripSaved}
          hasTrip={hasTrip}
          justSaved={justSaved}
          saveStatus={saveStatus}
        />
        <TopNavbar />

        <main
          id="dashboard-scroll-container"
          aria-label="RouteWise AI Travel Intelligence Dashboard"
          className="absolute inset-0 top-14 left-14 md:left-17 overflow-y-auto focus:outline-none scroll-smooth"
        >
          {children}
        </main>
      </div>
    </TooltipProvider>
  );
}
