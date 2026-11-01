import { useDashboardNavigation } from "../navigation";
import { primaryNavigation } from "./app-sidebar";

const SECTION_HEADINGS: Record<string, string> = {
  overview: "Overview",
  "route-map": "Route Map",
  routes: "Routes",
  "route-matrix": "Route Matrix",
  "reality-simulator": "Reality Check Simulator",
  "financial-modeling": "Trip Financial Modeling",
  "culinary-radar": "Culinary Transit Radar",
  "personalized-travel": "Personalized Travel Architecture",
};

export function TopNavbar() {
  const { activeSection } = useDashboardNavigation();
  const cleanKey = activeSection ? activeSection.replace(/^[/#]+/, "") : "overview";
  const heading =
    SECTION_HEADINGS[cleanKey] ||
    primaryNavigation.find((item) => item.href === cleanKey)?.label ||
    "Overview";

  return (
    <header className="absolute left-0 right-0 top-0 z-20 flex h-14 items-center border-b border-sidebar-border bg-sidebar/95 px-5 backdrop-blur-md md:left-17 md:px-8 transition-colors duration-200">
      <h1 className="text-sm sm:text-base font-semibold tracking-tight text-foreground">
        {heading}
      </h1>
    </header>
  );
}
