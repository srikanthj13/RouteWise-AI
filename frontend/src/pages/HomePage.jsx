import React from "react";
import { useTheme } from "../context/ThemeContext";
import { RouteWiseWordmark } from "../components/ui/RouteWiseWordmark";
import StatsCounter from "../components/ui/stats-counter";
import { FaqAccordion } from "../components/ui/faq-accordion";
import TextAnimation from "../components/ui/staggerText";

const introductionLines = [
  "Travel is more than getting from one place to another.",
  "It is about making the right decisions along the way.",
  "RouteWise AI brings routes, travel comparisons, and",
  "personalised journey planning together in one place.",
  "Explore your options, understand the trade-offs,",
  "and plan your next journey with greater clarity.",
];

const routeWiseFaqs = [
  {
    question: "What is RouteWise AI?",
    answer:
      "RouteWise AI is an intelligent travel-planning platform that helps you explore travel options, compare routes, understand estimated journey costs, and build personalised itineraries from one place.",
  },
  {
    question: "How does RouteWise AI help me choose a route?",
    answer:
      "Enter your source and destination, choose your preferred travel approach, and explore the available route options. RouteWise AI helps you compare journey time, estimated cost, route details, and other useful travel factors so you can make a more informed decision.",
  },
  {
    question: "What do Balanced, Affordable, and Fast mean?",
    answer:
      "These preferences help tailor route recommendations to your priorities. Balanced considers an overall trade-off, Affordable prioritises lower estimated travel costs, and Fast prioritises shorter journey times. The options shown depend on the route data available.",
  },
  {
    question: "Can I compare different modes of transportation?",
    answer:
      "RouteWise AI is designed to help you explore different travel options, including available train, bus, and flight connections. The modes and route details displayed depend on the data available for your selected journey.",
  },
  {
    question: "Does RouteWise AI provide exact ticket prices and availability?",
    answer:
      "RouteWise AI can present estimated journey costs and relevant booking options. Prices, schedules, seat availability, and final booking conditions may change. Always verify the latest details with the respective travel provider before booking.",
  },
  {
    question: "Can RouteWise AI create a personalised itinerary?",
    answer:
      "Yes. The itinerary feature helps organise your journey based on your selected travel duration and preferences. You can choose from available travel moods or provide your own preferences to shape the suggested itinerary.",
  },
  {
    question: "Can I save my planned journeys?",
    answer:
      "Yes. The Saved Trips section lets you keep journeys you have saved so you can revisit your travel plans without having to create them again.",
  },
  {
    question: "Can I estimate the total cost of my trip?",
    answer:
      "RouteWise AI includes trip financial modelling to help you understand estimated travel expenses and compare the financial implications of different journey options. Treat these figures as planning estimates rather than guaranteed final prices.",
  },
  {
    question: "Does RouteWise AI consider environmental impact?",
    answer:
      "The platform includes CO₂-related information to help you consider the environmental impact of your travel choices alongside factors such as journey time and estimated cost.",
  },
  {
    question: "Is RouteWise AI a ticket-booking platform?",
    answer:
      "RouteWise AI focuses on travel discovery, comparison, planning, and itinerary assistance. Where available, it can direct you to external travel providers to continue with booking. Your ticket purchase and booking confirmation are handled by the respective provider.",
  },
];

/**
 * RouteWiseIntroduction Section
 * Renders editorial typography line by line, animating each line
 * progressively with word-by-word reveal as it enters the viewport.
 * Resets when scrolled out of view and replays on every scroll cycle.
 */
function RouteWiseIntroduction() {
  return (
    <section className="relative w-full py-28 sm:py-36 md:py-44 bg-transparent">
      <div className="max-w-6xl mx-auto px-6 sm:px-10 md:px-14">
        <div className="flex flex-col items-start space-y-2 sm:space-y-3">
          {introductionLines.map((line, index) => (
            <div key={index} className="overflow-hidden w-full text-left py-0.5">
              <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.18] sm:leading-[1.2] text-neutral-900 dark:text-neutral-100">
                <TextAnimation divideBy="word" delay={0.05} once={false}>
                  {line}
                </TextAnimation>
              </h2>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * HomePage
 *
 * Sequence:
 *  1. Full-screen RouteWise AI hero, containing only the title.
 *  2. Staggered-text introduction explaining RouteWise AI.
 *  3. Existing tagline and counter section.
 *  4. Existing FAQ section.
 */
function HomePage() {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  return (
    <main className="relative bg-transparent">
      {/* ── 1. FULL-SCREEN HERO (CONTAINING ONLY THE TITLE) ────────────────── */}
      <section className="relative w-full h-[100svh] min-h-[600px] flex items-center justify-center px-6 pointer-events-none">
        <RouteWiseWordmark />
      </section>

      {/* ── 2. STAGGERED-TEXT INTRODUCTION (LINE BY LINE AS USER SCROLLS) ──── */}
      <RouteWiseIntroduction />

      {/* ── 3. TAGLINE & STATS COUNTER SECTION ─────────────────────────────── */}
      <section className="relative w-full py-24 sm:py-32 px-6 sm:px-10 md:px-14 bg-transparent flex items-center justify-center">
        <div className="relative z-10 w-full max-w-6xl mx-auto select-none">
          <div className="flex flex-col lg:flex-row items-center lg:items-stretch justify-between gap-8 sm:gap-12 lg:gap-16">
            {/* ── LEFT COLUMN: TAGLINE ── */}
            <div className="flex-1 flex flex-col justify-center text-center lg:text-left">
              <h2
                className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight leading-[1.08] transition-colors duration-300"
                style={{
                  color: isDark ? "#FFFFFF" : "#000000",
                  fontFamily: "'Manrope', system-ui, -apple-system, sans-serif",
                  letterSpacing: "-0.035em",
                }}
              >
                One destination.
                <br />
                Endless possibilities.
              </h2>
            </div>

            {/* ── THIN DIVIDER (Vertical on Desktop, Horizontal on Mobile) ── */}
            <div
              className="w-full h-px lg:w-px lg:h-auto self-stretch my-2 lg:my-3 transition-colors duration-300"
              style={{
                backgroundColor: isDark
                  ? "rgba(255, 255, 255, 0.15)"
                  : "rgba(0, 0, 0, 0.12)",
              }}
              aria-hidden="true"
            />

            {/* ── RIGHT COLUMN: THREE STATISTICS ── */}
            <div className="flex-1 flex flex-col justify-center items-center lg:items-start space-y-6 sm:space-y-8 lg:pl-6 text-center lg:text-left">
              {/* Stat 1: Travel Modes Compared */}
              <div className="flex flex-col">
                <span
                  className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-none"
                  style={{
                    color: isDark ? "#FFFFFF" : "#000000",
                    fontFamily: "'Manrope', system-ui, -apple-system, sans-serif",
                    letterSpacing: "-0.02em",
                  }}
                >
                  <StatsCounter value={4} padZero duration={1.5} />
                </span>
                <span
                  className="mt-2 text-xs sm:text-sm font-semibold tracking-wider uppercase transition-colors duration-300"
                  style={{
                    color: isDark
                      ? "rgba(255, 255, 255, 0.7)"
                      : "rgba(0, 0, 0, 0.7)",
                    fontFamily: "'Manrope', system-ui, -apple-system, sans-serif",
                  }}
                >
                  Travel Modes Compared
                </span>
                <span
                  className="mt-1 text-xs font-medium tracking-normal transition-colors duration-300"
                  style={{
                    color: isDark
                      ? "rgba(255, 255, 255, 0.45)"
                      : "rgba(0, 0, 0, 0.45)",
                    fontFamily: "'Manrope', system-ui, -apple-system, sans-serif",
                  }}
                >
                  Flights · Trains · Buses · Multimodal
                </span>
              </div>

              {/* Stat 2: Route Ranking Preferences */}
              <div className="flex flex-col">
                <span
                  className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-none"
                  style={{
                    color: isDark ? "#FFFFFF" : "#000000",
                    fontFamily: "'Manrope', system-ui, -apple-system, sans-serif",
                    letterSpacing: "-0.02em",
                  }}
                >
                  <StatsCounter value={3} padZero duration={1.5} />
                </span>
                <span
                  className="mt-2 text-xs sm:text-sm font-semibold tracking-wider uppercase transition-colors duration-300"
                  style={{
                    color: isDark
                      ? "rgba(255, 255, 255, 0.7)"
                      : "rgba(0, 0, 0, 0.7)",
                    fontFamily: "'Manrope', system-ui, -apple-system, sans-serif",
                  }}
                >
                  Route Ranking Preferences
                </span>
                <span
                  className="mt-1 text-xs font-medium tracking-normal transition-colors duration-300"
                  style={{
                    color: isDark
                      ? "rgba(255, 255, 255, 0.45)"
                      : "rgba(0, 0, 0, 0.45)",
                    fontFamily: "'Manrope', system-ui, -apple-system, sans-serif",
                  }}
                >
                  Cheapest · Fastest · Balanced
                </span>
              </div>

              {/* Stat 3: Maximum Itinerary Days */}
              <div className="flex flex-col">
                <span
                  className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight leading-none"
                  style={{
                    color: isDark ? "#FFFFFF" : "#000000",
                    fontFamily: "'Manrope', system-ui, -apple-system, sans-serif",
                    letterSpacing: "-0.02em",
                  }}
                >
                  <StatsCounter value={14} padZero duration={1.5} />
                </span>
                <span
                  className="mt-2 text-xs sm:text-sm font-semibold tracking-wider uppercase transition-colors duration-300"
                  style={{
                    color: isDark
                      ? "rgba(255, 255, 255, 0.7)"
                      : "rgba(0, 0, 0, 0.7)",
                    fontFamily: "'Manrope', system-ui, -apple-system, sans-serif",
                  }}
                >
                  Maximum Itinerary Days
                </span>
                <span
                  className="mt-1 text-xs font-medium tracking-normal transition-colors duration-300"
                  style={{
                    color: isDark
                      ? "rgba(255, 255, 255, 0.45)"
                      : "rgba(0, 0, 0, 0.45)",
                    fontFamily: "'Manrope', system-ui, -apple-system, sans-serif",
                  }}
                >
                  Plan journeys from 1 to 14 days
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 4. FREQUENTLY ASKED QUESTIONS SECTION ─────────────────────────── */}
      <section className="relative w-full py-24 sm:py-32 px-4 sm:px-6 lg:px-8 bg-transparent">
        <FaqAccordion
          title="Frequently Asked Questions"
          items={routeWiseFaqs}
          className="w-full max-w-4xl mx-auto"
        />
      </section>
    </main>
  );
}

export default HomePage;
