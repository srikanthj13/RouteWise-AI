import React from "react";
import { motion } from "framer-motion";
import {
  Compass,
  Gauge,
  Network,
  SlidersHorizontal,
  Timer,
} from "lucide-react";

import { StaggeredGrid } from "@/components/ui/staggered-grid";
import { TeamRevealGrid } from "@/components/ui/team-reveal-grid";
import { GALLERY_IMAGES } from "@/config/trailImages";

// Self-contained, lightweight SVG transit vector patterns
const TRANSIT_GRID_TILES = [
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Crect width='200' height='200' fill='%23111827'/%3E%3Cpath d='M20 100 Q100 20 180 100 T340 100' fill='none' stroke='%2338bdf8' stroke-width='3' stroke-opacity='0.7'/%3E%3Ccircle cx='100' cy='60' r='5' fill='%23ffffff'/%3E%3Ccircle cx='180' cy='100' r='5' fill='%23ffffff'/%3E%3Cline x1='20' y1='100' x2='180' y2='100' stroke='%23374151' stroke-width='1.5' stroke-dasharray='4 4'/%3E%3Ctext x='25' y='180' font-family='monospace' font-size='10' fill='%239ca3af' font-weight='bold'%3ECORRIDOR ALIGNMENT%3C/text%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Crect width='200' height='200' fill='%230f172a'/%3E%3Ccircle cx='100' cy='100' r='75' fill='none' stroke='%23475569' stroke-width='1' stroke-dasharray='3 3'/%3E%3Ccircle cx='100' cy='100' r='50' fill='none' stroke='%236366f1' stroke-width='2' stroke-opacity='0.8'/%3E%3Ccircle cx='100' cy='100' r='25' fill='none' stroke='%2338bdf8' stroke-width='1.5'/%3E%3Ccircle cx='100' cy='100' r='4' fill='%23ffffff'/%3E%3Ctext x='25' y='180' font-family='monospace' font-size='10' fill='%239ca3af' font-weight='bold'%3ERADIAL HUB 01%3C/text%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Crect width='200' height='200' fill='%23030712'/%3E%3Cpath d='M30 170 L30 30 L170 30' fill='none' stroke='%23374151' stroke-width='1.5'/%3E%3Cpath d='M40 160 Q80 120 160 50' fill='none' stroke='%2310b981' stroke-width='3' stroke-linecap='round'/%3E%3Ccircle cx='70' cy='130' r='4' fill='%2334d399'/%3E%3Ccircle cx='110' cy='85' r='4' fill='%2334d399'/%3E%3Ccircle cx='140' cy='62' r='4' fill='%23ffffff'/%3E%3Ctext x='25' y='185' font-family='monospace' font-size='10' fill='%239ca3af' font-weight='bold'%3EPARETO FRONTIER%3C/text%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Crect width='200' height='200' fill='%2318181b'/%3E%3Cline x1='40' y1='20' x2='40' y2='180' stroke='%2352525b' stroke-width='2'/%3E%3Cline x1='160' y1='20' x2='160' y2='180' stroke='%2352525b' stroke-width='2'/%3E%3Cline x1='40' y1='60' x2='160' y2='60' stroke='%2371717a' stroke-width='2' stroke-dasharray='6 6'/%3E%3Cline x1='40' y1='100' x2='160' y2='100' stroke='%2371717a' stroke-width='2' stroke-dasharray='6 6'/%3E%3Cline x1='40' y1='140' x2='160' y2='140' stroke='%2371717a' stroke-width='2' stroke-dasharray='6 6'/%3E%3Cpath d='M40 80 Q100 120 160 80' fill='none' stroke='%23f59e0b' stroke-width='2.5'/%3E%3Ctext x='25' y='180' font-family='monospace' font-size='10' fill='%23a1a1aa' font-weight='bold'%3ERAIL SWITCH MATRIX%3C/text%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Crect width='200' height='200' fill='%230f172a'/%3E%3Cpath d='M20 160 C60 120, 80 140, 120 80 S160 60, 180 30' fill='none' stroke='%230284c7' stroke-width='3'/%3E%3Cpath d='M20 175 C60 135, 80 155, 120 95 S160 75, 180 45' fill='none' stroke='%2338bdf8' stroke-width='1.5' stroke-dasharray='4 2'/%3E%3Ccircle cx='120' cy='80' r='5' fill='%23ffffff'/%3E%3Ctext x='25' y='185' font-family='monospace' font-size='10' fill='%2394a3b8' font-weight='bold'%3EFLIGHT ARC TRAJECTORY%3C/text%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Crect width='200' height='200' fill='%23052e16'/%3E%3Cpath d='M30 150 Q100 80 170 150' fill='none' stroke='%2310b981' stroke-width='2'/%3E%3Cpath d='M50 130 Q100 90 150 130' fill='none' stroke='%2334d399' stroke-width='2'/%3E%3Cpath d='M70 115 Q100 100 130 115' fill='none' stroke='%236ee7b7' stroke-width='2'/%3E%3Ccircle cx='100' cy='100' r='3' fill='%23ffffff'/%3E%3Ctext x='25' y='180' font-family='monospace' font-size='10' fill='%2386efac' font-weight='bold'%3EECO EMISSION PROFILE%3C/text%3E%3C/svg%3E",
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Crect width='200' height='200' fill='%231e1b4b'/%3E%3Crect x='30' y='30' width='140' height='140' fill='none' stroke='%234338ca' stroke-width='1' stroke-dasharray='4 4'/%3E%3Cpolygon points='100,45 155,100 100,155 45,100' fill='none' stroke='%23818cf8' stroke-width='2'/%3E%3Ccircle cx='100' cy='100' r='8' fill='%23a5b4fc'/%3E%3Cline x1='100' y1='45' x2='100' y2='155' stroke='%236366f1' stroke-width='1'/%3E%3Cline x1='45' y1='100' x2='155' y2='100' stroke='%236366f1' stroke-width='1'/%3E%3Ctext x='25' y='185' font-family='monospace' font-size='10' fill='%23c7d2fe' font-weight='bold'%3EGEOSPATIAL ANCHOR%3C/text%3E%3C/svg%3E",
];

// Interactive Bento items highlighting RouteWise AI's core purpose, approach, and philosophy
const BENTO_ITEMS = [
  {
    id: "purpose",
    title: "Our Purpose",
    subtitle: "Overcoming Fragmentation",
    description:
      "Intercity travel across India is fragmented between separate reservation portals for rail networks, domestic aviation, and highway operators. RouteWise AI unifies schedule analysis, transit hubs, and transfer feasibility into a singular decision engine.",
    icon: <Compass className="size-4" strokeWidth={1.8} />,
  },
  {
    id: "approach",
    title: "Our Approach",
    subtitle: "Door-to-Door Reality",
    description:
      "Rather than advertising isolated in-transit durations, RouteWise models true door-to-door transit friction: urban highway commute, airport security buffers, station platform margins, and baggage claim delays.",
    icon: <Timer className="size-4" strokeWidth={1.8} />,
  },
  {
    id: "multimodal",
    title: "Multimodal Connectivity",
    subtitle: "Cross-Modal Synthesis",
    description:
      "Intelligently evaluates Indian Railways express corridors, domestic airline arcs, and national expressway coaches, seamlessly connecting secondary regional cities through strategic transit transfer hubs.",
    icon: <Network className="size-4" strokeWidth={1.8} />,
  },
  {
    id: "planning",
    title: "Personalised Planning",
    subtitle: "Contextual Travel Architecture",
    description:
      "Empowers travelers to evaluate journeys through custom preference weightings (Balanced, Fast, Affordable), generating day-by-day itinerary structures and authentic railway culinary stop guides.",
    icon: <SlidersHorizontal className="size-4" strokeWidth={1.8} />,
  },
  {
    id: "decisions",
    title: "Better Decisions",
    subtitle: "Multi-Criteria Pareto Analysis",
    description:
      "Calculates multi-objective Pareto scores and applies ISO 14064 greenhouse gas emission benchmarks, enabling transparent, mathematically grounded travel comparisons across time, money, and ecological footprint.",
    icon: <Gauge className="size-4" strokeWidth={1.8} />,
  },
];

// Exactly three verified team members with original high-resolution portraits
const members = [
  {
    id: "j-srikanth",
    name: "J. Srikanth",
    role: "UI/UX Designer & Frontend Engineer",
    expertise:
      "Designed the complete user experience and visual interface of RouteWise AI, and developed the entire frontend, including responsive layouts, interactive components, visual systems and the overall application interface.",
    image: "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793556401/J._Srikanth.png",
    imageAlt: "J. Srikanth",
    imagePosition: "center",
  },
  {
    id: "pronay-dutta",
    name: "Pronay Dutta",
    role: "Backend & API Engineer",
    expertise:
      "Designed and developed the backend architecture and API systems of RouteWise AI, including database integration, server-side logic, data management and the core services that connect the platform's features.",
    image: "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793557530/Pronay_Dutta.png",
    imageAlt: "Pronay Dutta",
    imagePosition: "center",
  },
  {
    id: "p-sai-teja",
    name: "P. Sai Teja",
    role: "AI/ML & Route Optimization Engineer",
    expertise:
      "Designed and developed the AI and route optimization systems of RouteWise AI, including intelligent travel recommendations, itinerary generation, route analysis and the decision-making logic behind the platform.",
    image: "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793557533/P._Sai_Teja.png",
    imageAlt: "P. Sai Teja",
    imagePosition: "center",
  },
];

function AboutPage() {
  return (
    <main className="min-h-screen w-full bg-transparent transition-colors duration-300 overflow-x-hidden pb-16">
      {/* ── 1. Staggered Grid About Us Experience ── */}
      <StaggeredGrid
        images={GALLERY_IMAGES}
        bentoItems={BENTO_ITEMS}
        centerText="ABOUT US"
      />

      {/* ── Subtle Gradient Divider with Viewport Fade-In ── */}
      <div className="w-full flex justify-center items-center px-4 sm:px-6 lg:px-8 my-4 sm:my-6">
        <motion.div
          initial={{ opacity: 0, scaleX: 0.8 }}
          whileInView={{ opacity: 1, scaleX: 1 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="w-full max-w-4xl 2xl:max-w-5xl h-px bg-gradient-to-r from-transparent via-neutral-300 dark:via-white/40 to-transparent"
        />
      </div>

      {/* ── 2. Team Reveal Grid with Balanced Spacing ── */}
      <TeamRevealGrid
        eyebrow=""
        title="Meet the Team"
        description=""
        members={members}
        defaultActiveMemberId={null}
        autoPlay={false}
        className="pt-4 sm:pt-6 pb-16 sm:pb-20"
      />
    </main>
  );
}

export default AboutPage;
