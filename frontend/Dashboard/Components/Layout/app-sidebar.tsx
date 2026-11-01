import {
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  Coins,
  Compass,
  FileText,
  LayoutDashboard,
  Map,
  MoonStar,
  Sparkles,
  SunDim,
  Table2,
  Timer,
  Utensils,
} from "lucide-react";
import { useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

import { SidebarToggleIcon } from "../../Assets/icons";
import { Logo } from "../../Assets/logo";
import { ProfileMenu } from "../Shared/profile-menu";
import {
  SidebarNavigationItem,
  type NavigationItem,
} from "./sidebar-navigation-item";

export const primaryNavigation: NavigationItem[] = [
  {
    href: "overview",
    label: "01. Overview",
    shortLabel: "Overview",
    num: "01",
    icon: LayoutDashboard,
  },
  {
    href: "route-map",
    label: "02. Route Map",
    shortLabel: "Route Map",
    num: "02",
    icon: Map,
  },
  {
    href: "routes",
    label: "03. Routes & Modes",
    shortLabel: "Routes",
    num: "03",
    icon: Compass,
  },
  {
    href: "route-matrix",
    label: "04. Route Matrix",
    shortLabel: "Matrix",
    num: "04",
    icon: Table2,
  },
  {
    href: "reality-simulator",
    label: "05. Reality Check Simulator",
    shortLabel: "Simulator",
    num: "05",
    icon: Timer,
  },
  {
    href: "financial-modeling",
    label: "06. Trip Financial Modeling",
    shortLabel: "Financial",
    num: "06",
    icon: Coins,
  },
  {
    href: "culinary-radar",
    label: "07. Culinary Transit Radar",
    shortLabel: "Culinary Radar",
    num: "07",
    icon: Utensils,
  },
  {
    href: "personalized-travel",
    label: "08. Personalized Travel Architecture",
    shortLabel: "Architecture",
    num: "08",
    icon: Sparkles,
  },
];

type ThemeProps = {
  isDark: boolean;
  onThemeChange: (isDark: boolean) => void;
};

type AppSidebarProps = {
  onExportDossier?: () => void;
  onBookmarkTrip?: () => void;
  isTripSaved?: boolean;
  hasTrip?: boolean;
  justSaved?: boolean;
  saveStatus?: string | null;
};

export function AppSidebar({
  onExportDossier,
  onBookmarkTrip,
  isTripSaved = false,
  hasTrip = false,
  justSaved = false,
  saveStatus = null,
}: AppSidebarProps) {
  return (
    <aside
      aria-label="Primary navigation"
      className="absolute inset-y-0 left-0 z-30 flex w-14 md:w-17 flex-col items-center justify-between border-r border-sidebar-border bg-sidebar px-1.5 md:px-2.5 py-4 text-sidebar-foreground"
    >
      <div className="flex w-full flex-col items-center gap-4 md:gap-5">
        <div className="flex w-full justify-center border-b border-sidebar-border pb-3 md:pb-4">
          <Logo compact />
        </div>

        <nav className="flex flex-col items-center gap-1.5 md:gap-2 border-b border-sidebar-border pb-3 overflow-y-auto no-scrollbar">
          {primaryNavigation.map((item) => (
            <SidebarNavigationItem key={item.href} item={item} />
          ))}
        </nav>
      </div>

      <div className="flex flex-col items-center gap-2.5 md:gap-3">
        {/* Saved Trips / Bookmark action positioned immediately above PDF Dossier View */}
        <Tooltip>
          <TooltipTrigger
            type="button"
            aria-label={
              !hasTrip
                ? "No trip selected to bookmark"
                : isTripSaved || justSaved
                ? "Trip Bookmarked"
                : "Bookmark Trip"
            }
            disabled={!hasTrip}
            onClick={onBookmarkTrip}
            className={cn(
              buttonVariants({ variant: "ghost", size: "icon-lg" }),
              "rounded-xl cursor-pointer transition-all duration-200",
              isTripSaved || justSaved
                ? "text-foreground bg-accent/40"
                : "text-muted-foreground hover:text-foreground",
              !hasTrip && "opacity-40 cursor-not-allowed hover:text-muted-foreground"
            )}
          >
            {justSaved ? (
              <BookmarkCheck
                aria-hidden="true"
                className="size-5 text-emerald-500 fill-emerald-500/20"
                strokeWidth={2}
              />
            ) : (
              <Bookmark
                aria-hidden="true"
                className={cn(
                  "size-5 transition-transform duration-200",
                  isTripSaved && "fill-current scale-105"
                )}
                strokeWidth={1.8}
              />
            )}
          </TooltipTrigger>
          <TooltipContent side="right">
            {saveStatus
              ? saveStatus
              : !hasTrip
              ? "Select or plan a trip first to bookmark"
              : isTripSaved
              ? "Trip already saved in Saved Trips"
              : "Bookmark Trip to Saved Trips"}
          </TooltipContent>
        </Tooltip>

        {onExportDossier && (
          <Tooltip>
            <TooltipTrigger
              type="button"
              aria-label="Export PDF Dossier"
              onClick={onExportDossier}
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon-lg" }),
                "rounded-xl text-muted-foreground hover:text-foreground cursor-pointer"
              )}
            >
              <FileText aria-hidden="true" className="size-5" strokeWidth={1.8} />
            </TooltipTrigger>
            <TooltipContent side="right">Export PDF Dossier</TooltipContent>
          </Tooltip>
        )}
        <ProfileMenu placement="sidebar" />
      </div>
    </aside>
  );
}

export function MobileNavigation({
  isDark,
  onThemeChange,
}: ThemeProps) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        aria-label="Open navigation menu"
        className={cn(
          buttonVariants({ variant: "ghost", size: "icon-lg" }),
          "text-foreground md:hidden cursor-pointer"
        )}
      >
        <SidebarToggleIcon aria-hidden="true" className="size-5" />
      </SheetTrigger>

      <SheetContent
        side="left"
        showCloseButton={false}
        className="w-4/5 gap-0 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground sm:max-w-xs"
      >
        <SheetHeader className="flex-row items-center justify-between gap-3 border-b border-sidebar-border px-4 py-4">
          <SheetTitle>
            <Logo showName compact />
          </SheetTitle>
          <SheetClose
            aria-label="Close navigation menu"
            className={cn(
              buttonVariants({ variant: "ghost", size: "icon-lg" }),
              "text-muted-foreground hover:text-foreground cursor-pointer"
            )}
          >
            <ChevronLeft aria-hidden="true" className="size-5" />
          </SheetClose>
          <SheetDescription className="sr-only">
            Navigate between RouteWise dashboard sections
          </SheetDescription>
        </SheetHeader>

        <nav className="flex flex-col gap-1 overflow-y-auto p-3">
          {primaryNavigation.map((item) => (
            <SidebarNavigationItem
              key={item.href}
              item={item}
              showLabel
              onNavigate={() => setOpen(false)}
            />
          ))}
        </nav>

        <SheetFooter className="mt-auto border-t border-sidebar-border p-4">
          <div className="flex w-full items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold">
              {isDark ? (
                <MoonStar aria-hidden="true" className="size-4" />
              ) : (
                <SunDim aria-hidden="true" className="size-4.5" />
              )}
              <span>{isDark ? "AMOLED Dark" : "Light Mode"}</span>
            </div>
            <Switch
              checked={isDark}
              onCheckedChange={onThemeChange}
              aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
            />
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
