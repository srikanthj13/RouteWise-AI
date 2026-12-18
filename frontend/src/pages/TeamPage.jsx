import { Link } from "react-router-dom";

const teamMembers = [
  {
    name: "P. Sai Teja",
    roll: "2330419",
    role: "System Architecture, Geospatial Algorithms & Backend Integration",
    image: "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793557533/P._Sai_Teja.png",
    focus: [
      "Multi-modal route synthesis & transit graph traversal",
      "FastAPI endpoint architecture & concurrency handling",
      "Geospatial coordinate mapping and expressway distance modeling",
    ],
    initials: "ST",
    gradient: "from-sky-500 to-cyan-500",
  },
  {
    name: "Pronay Dutta",
    roll: "2330389",
    role: "React UI/UX Architecture, Leaflet OSM Mapping & Interactive Simulations",
    image: "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793557530/Pronay_Dutta.png",
    focus: [
      "Modern React 18 & Vite frontend architecture",
      "Interactive Leaflet mapping with zero watermarking standard tiles",
      "Door-to-Door travel simulator & responsive component design",
    ],
    initials: "PD",
    gradient: "from-violet-500 to-indigo-500",
  },
  {
    name: "J. Srikanth",
    roll: "2330376",
    role: "Travel Intelligence Engine, Database Modeling, Security & Authentication",
    image: "https://res.cloudinary.com/ruirbbbj/image/upload/f_auto,q_auto/v1793556401/J._Srikanth.png",
    focus: [
      "Multi-criteria mathematical Pareto scoring algorithms",
      "Encrypted local profile vault & Argon2id key custody",
      "Per-profile SQLCipher database isolation & local persistence",
    ],
    initials: "JS",
    gradient: "from-emerald-500 to-teal-500",
  },
];

function TeamPage() {
  return (
    <main className="min-h-screen px-4 pt-28 pb-20 sm:px-6 lg:px-8 bg-transparent transition-colors duration-300">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="mb-12 text-center">
          <div
            className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-black uppercase tracking-wider text-sky-600 dark:text-sky-400 mb-3"
            style={{
              borderColor: "var(--pill-border)",
              backgroundColor: "var(--pill-bg)",
            }}
          >
            <span>Engineering & Design</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight" style={{ color: "var(--fg)" }}>
            Our Team
          </h1>
          <p className="mt-3 text-xs sm:text-base max-w-2xl mx-auto leading-relaxed" style={{ color: "var(--muted)" }}>
            The engineers and researchers behind the RouteWise AI multi-modal transit decision engine.
          </p>
        </div>

        {/* Team Members Grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 mb-16">
          {teamMembers.map((member) => (
            <div
              key={member.roll}
              className="rounded-3xl border p-6 flex flex-col justify-between transition duration-200 hover:scale-[1.01] hover:shadow-lg backdrop-blur-xl"
              style={{
                backgroundColor: "var(--card-glass-bg, var(--card-bg))",
                borderColor: "var(--card-glass-border, var(--card-border))",
              }}
            >
              <div>
                {/* Avatar / Badge */}
                <div className="flex items-center justify-between mb-4">
                  {member.image ? (
                    <img
                      src={member.image}
                      alt={member.name}
                      className="h-12 w-12 rounded-2xl object-cover shadow-md border border-neutral-300 dark:border-neutral-700"
                    />
                  ) : (
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr ${member.gradient} text-white font-extrabold text-base shadow-md`}
                    >
                      {member.initials}
                    </div>
                  )}
                  <span
                    className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full border"
                    style={{
                      borderColor: "var(--pill-border)",
                      backgroundColor: "var(--pill-bg)",
                      color: "var(--muted)",
                    }}
                  >
                    Roll: {member.roll}
                  </span>
                </div>

                <h2 className="text-lg font-black tracking-tight" style={{ color: "var(--fg)" }}>
                  {member.name}
                </h2>
                <p className="text-xs font-extrabold text-sky-600 dark:text-sky-400 mt-1 leading-snug">
                  {member.role}
                </p>

                <div className="mt-5 border-t pt-4" style={{ borderColor: "var(--border)" }}>
                  <h3 className="text-[11px] font-black uppercase tracking-wider mb-2" style={{ color: "var(--muted)" }}>
                    Key Technical Contributions:
                  </h3>
                  <ul className="space-y-1.5">
                    {member.focus.map((item, i) => (
                      <li key={i} className="text-xs leading-relaxed flex items-start gap-2" style={{ color: "var(--muted)" }}>
                        <span className="text-sky-500 font-bold shrink-0 mt-0.5">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-6 pt-3 border-t text-[11px] font-semibold" style={{ borderColor: "var(--border)", color: "var(--muted)" }}>
                Major Project Development &bull; 2026
              </div>
            </div>
          ))}
        </div>

        {/* Academic Supervision & Institution Block */}
        <div
          className="rounded-3xl border p-8 sm:p-10 mb-12 relative overflow-hidden backdrop-blur-xl"
          style={{
            backgroundColor: "var(--card-glass-bg, var(--card-bg))",
            borderColor: "var(--card-glass-border, var(--card-border))",
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-black uppercase tracking-wider text-violet-800 dark:bg-violet-900/40 dark:text-violet-300 mb-3">
                Academic Supervision
              </span>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight" style={{ color: "var(--fg)" }}>
                Prof. S. N. Mishra
              </h2>
              <p className="text-xs sm:text-sm font-semibold mt-1" style={{ color: "var(--muted)" }}>
                Project Supervisor &bull; School of Electronics Engineering
              </p>
              <p className="text-xs font-medium mt-0.5 text-sky-600 dark:text-sky-400">
                KIIT (Deemed to be University), Bhubaneswar, Odisha, India
              </p>
              <p className="mt-4 text-xs sm:text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
                Supervised under the B.Tech Major Project initiative, focusing on the research and development of scalable intelligent transportation algorithms, ISO 14064 carbon modeling, and multi-criteria transit decision support systems.
              </p>
            </div>

            <div
              className="rounded-2xl border p-5 sm:max-w-xs shrink-0"
              style={{
                backgroundColor: "var(--pill-bg)",
                borderColor: "var(--card-border)",
              }}
            >
              <h3 className="text-xs font-black uppercase tracking-wider mb-2" style={{ color: "var(--fg)" }}>
                Standards Applied
              </h3>
              <ul className="text-xs space-y-1.5" style={{ color: "var(--muted)" }}>
                <li>&bull; ISO/IEC 25010 (Software Quality)</li>
                <li>&bull; Argon2id / SQLCipher 4 (Local Vault Security)</li>
                <li>&bull; ISO 14064 (GHG Carbon Accounting)</li>
                <li>&bull; W3C WCAG 2.1 AA (Accessibility)</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Navigation Action */}
        <div className="text-center pt-4">
          <Link
            to="/booking"
            className="inline-flex items-center gap-2 rounded-2xl bg-sky-600 px-6 py-3 text-xs font-extrabold text-white shadow-md shadow-sky-600/20 transition hover:bg-sky-500 active:scale-95"
          >
            <span>Explore the Platform</span>
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </Link>
        </div>
      </div>
    </main>
  );
}

export default TeamPage;
