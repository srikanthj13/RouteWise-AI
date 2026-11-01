import React from "react";
import { MorphText } from "@/components/ui/morph-text";

function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen w-full px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-24 bg-transparent transition-colors duration-300">
      {/* ── 1. Centred Morph Text Heading & Subtitle ── */}
      <div className="w-full max-w-4xl mx-auto pt-4 pb-2 text-center">
        <MorphText
          words={["PRIVACY", "TRANSPARENCY", "PROTECTION"]}
          interval={3000}
          subtext="Your Privacy. Our Responsibility."
          fontSize="clamp(2.8rem, 8vw, 7rem)"
          fontFamily='"Space Grotesk", sans-serif'
          className="w-full"
          textClassName="text-center font-bold tracking-tight text-foreground"
        />

        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground text-center mt-6">
          Our Privacy Policy
        </h2>
      </div>

      {/* ── 2. Left-Aligned Document Policy Body (Plain Transparent Background) ── */}
      <article className="w-full max-w-4xl mx-auto mt-12 text-left space-y-10">
        {/* ── Section 1 ── */}
        <section className="space-y-3 border-b border-sidebar-border/60 pb-8">
          <h3 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
            1. Introduction and Operational Scope
          </h3>
          <p className="text-sm sm:text-base leading-relaxed text-muted-foreground font-medium">
            RouteWise AI is an intelligent multi-modal transportation analysis platform engineered to evaluate and compare intercity travel options across India within a unified system. This document outlines what information is collected, how transit evaluations are processed, and how user privacy is maintained across our interfaces.
          </p>
          <p className="text-sm sm:text-base leading-relaxed text-muted-foreground font-medium">
            RouteWise AI operates solely as an informational routing advisor and travel decision engine. We do not sell tickets, process financial payments, or act as a commercial travel agency. All booking actions initiated through our interface redirect users to official external booking providers.
          </p>
        </section>

        {/* ── Section 2 ── */}
        <section className="space-y-3 border-b border-sidebar-border/60 pb-8">
          <h3 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
            2. Categories of Information Collected
          </h3>
          <p className="text-sm sm:text-base leading-relaxed text-muted-foreground font-medium">
            Depending on your interaction with the platform, RouteWise AI processes the following inputs:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-muted-foreground font-medium">
            <li>
              <strong className="text-foreground">Transit Query Parameters:</strong> Origin city, destination city, target journey date, and routing strategy preference (Balanced, Affordable, or Fast).
            </li>
            <li>
              <strong className="text-foreground">Account and Authentication Data:</strong> Email address provided during passwordless sign-in; optional profile display name.
            </li>
            <li>
              <strong className="text-foreground">Itinerary Customization Inputs:</strong> Selected travel duration in days, travel mood presets, and optional traveler notes used to shape custom daily schedules.
            </li>
            <li>
              <strong className="text-foreground">Simulation Parameters:</strong> Traveler counts, accommodation tier selections, luggage check-in choices, and rush-hour commute variables.
            </li>
          </ul>
        </section>

        {/* ── Section 3 ── */}
        <section className="space-y-3 border-b border-sidebar-border/60 pb-8">
          <h3 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
            3. How Information is Used and Processed
          </h3>
          <p className="text-sm sm:text-base leading-relaxed text-muted-foreground font-medium">
            Collected parameters are used exclusively to deliver multi-modal transit analysis and journey architecture:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-muted-foreground font-medium">
            <li>
              <strong className="text-foreground">Schedule Analysis:</strong> Evaluating timetables, intermediate railway junctions, airport nodes, and transfer feasibility.
            </li>
            <li>
              <strong className="text-foreground">Pareto Decision Scoring:</strong> Calculating composite scores balancing transit duration, ticket cost, and transfer friction against traveler priorities.
            </li>
            <li>
              <strong className="text-foreground">Carbon Accounting:</strong> Modeling estimated passenger-kilometer emissions aligned with ISO 14064 methodology.
            </li>
          </ul>
        </section>

        {/* ── Section 4 ── */}
        <section className="space-y-3 border-b border-sidebar-border/60 pb-8">
          <h3 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
            4. Passwordless Authentication and Session Security
          </h3>
          <p className="text-sm sm:text-base leading-relaxed text-muted-foreground font-medium">
            RouteWise AI employs a passwordless authentication model designed to minimize credential risks:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-muted-foreground font-medium">
            <li>
              <strong className="text-foreground">Email One-Time Passcodes:</strong> A temporary 6-digit numeric passcode is dispatched via email, expiring after 10 minutes and invalidated immediately upon verification.
            </li>
            <li>
              <strong className="text-foreground">Zero Stored Passwords:</strong> We do not prompt for, collect, or store account passwords or password hashes in our database.
            </li>
            <li>
              <strong className="text-foreground">Session Security:</strong> Verified sessions issue a digitally signed JSON Web Token (JWT) conforming to RFC 7519, stored client-side under <code className="font-mono text-xs text-foreground bg-secondary px-1 py-0.5 rounded">routewise_token</code> to authorize API requests.
            </li>
          </ul>
        </section>

        {/* ── Section 5 ── */}
        <section className="space-y-3 border-b border-sidebar-border/60 pb-8">
          <h3 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
            5. Engine Operations and Non-Monetization
          </h3>
          <p className="text-sm sm:text-base leading-relaxed text-muted-foreground font-medium">
            Corridor search queries are processed statelessly in backend memory. Route options and trade-off calculations do not track individual cross-site web browsing history. High-volume corridor results may be cached temporarily in the database to optimize response times for subsequent user queries.
          </p>
          <p className="text-sm sm:text-base leading-relaxed text-muted-foreground font-medium">
            RouteWise AI maintains a strict non-monetization policy regarding personal data: search queries, travel corridors, budget models, and itinerary parameters are never sold, rented, or licensed to commercial advertising networks, data brokers, or marketing profiling systems.
          </p>
        </section>

        {/* ── Section 6 ── */}
        <section className="space-y-3 border-b border-sidebar-border/60 pb-8">
          <h3 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
            6. Saved Journeys and Storage Architecture
          </h3>
          <p className="text-sm sm:text-base leading-relaxed text-muted-foreground font-medium">
            RouteWise AI implements a dual-tier storage architecture for bookmarked journeys and itineraries:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-muted-foreground font-medium">
            <li>
              <strong className="text-foreground">Guest Users:</strong> Saved trips are stored strictly in client-side local storage (<code className="font-mono text-xs text-foreground bg-secondary px-1 py-0.5 rounded">routewise_guest_saved_trips</code>). Data remains entirely on your device and is not transmitted to our servers.
            </li>
            <li>
              <strong className="text-foreground">Authenticated Users:</strong> Bookmarks are stored in our MongoDB database (with an in-memory local fallback) mapped to your account ID, enabling access across active sessions.
            </li>
            <li>
              <strong className="text-foreground">User Control:</strong> You can delete any saved journey at any time directly through the Saved Trips interface.
            </li>
          </ul>
        </section>

        {/* ── Section 7 ── */}
        <section className="space-y-3 border-b border-sidebar-border/60 pb-8">
          <h3 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
            7. Third-Party Services and External Booking Links
          </h3>
          <p className="text-sm sm:text-base leading-relaxed text-muted-foreground font-medium">
            When you select a transit route to book, RouteWise AI redirects you to official external booking providers:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-muted-foreground font-medium">
            <li>Indian Railways portal (IRCTC) for rail bookings.</li>
            <li>Direct airline reservation websites or flight aggregators for aviation.</li>
            <li>State transport corporations and redBus for intercity coaches.</li>
          </ul>
          <p className="text-sm sm:text-base leading-relaxed text-muted-foreground font-medium">
            RouteWise AI does not collect, process, or store credit cards, debit cards, bank account details, or UPI credentials. All financial transactions are executed exclusively on the external third-party booking portals, governed by the respective provider&apos;s independent privacy and financial security terms.
          </p>
        </section>

        {/* ── Section 8 ── */}
        <section className="space-y-3 border-b border-sidebar-border/60 pb-8">
          <h3 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
            8. Geospatial Mapping and Zero-Tracking Policy
          </h3>
          <p className="text-sm sm:text-base leading-relaxed text-muted-foreground font-medium">
            Interactive corridor maps in RouteWise AI utilize the open-source Leaflet library with standard OpenStreetMap cartographic tiles and the Open Source Routing Machine (OSRM) for highway network calculations.
          </p>
          <p className="text-sm sm:text-base leading-relaxed text-muted-foreground font-medium">
            Our mapping implementation requires zero proprietary API keys or commercial surveillance services. We do not inject behavioral tracking pixels, commercial fingerprinting scripts, cross-site telemetry, or location surveillance monitors into the map canvas or route inspection tools.
          </p>
        </section>

        {/* ── Section 9 ── */}
        <section className="space-y-3 border-b border-sidebar-border/60 pb-8">
          <h3 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
            9. Data Storage, Retention and Security Safeguards
          </h3>
          <p className="text-sm sm:text-base leading-relaxed text-muted-foreground font-medium">
            We employ technical and administrative safeguards to protect user data:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-muted-foreground font-medium">
            <li>
              <strong className="text-foreground">Encryption in Transit:</strong> Client-server communications utilize Transport Layer Security (TLS/HTTPS).
            </li>
            <li>
              <strong className="text-foreground">Input Validation:</strong> API requests are validated via strict Pydantic schemas to prevent injection vulnerabilities.
            </li>
            <li>
              <strong className="text-foreground">Token Expiry:</strong> Authentication tokens remain valid for up to 30 days. Signing out immediately clears client tokens.
            </li>
            <li>
              <strong className="text-foreground">Database Records:</strong> User data is retained while the account remains active and is purged upon account deletion.
            </li>
          </ul>
        </section>

        {/* ── Section 10 ── */}
        <section className="space-y-3">
          <h3 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
            10. User Rights, Minors and Policy Amendments
          </h3>
          <p className="text-sm sm:text-base leading-relaxed text-muted-foreground font-medium">
            You retain complete operational control over your data on RouteWise AI:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-sm sm:text-base text-muted-foreground font-medium">
            <li>
              <strong className="text-foreground">Record Deletion:</strong> Removing a saved trip deletes it immediately from the database or local browser storage.
            </li>
            <li>
              <strong className="text-foreground">Session Termination:</strong> Signing out from the Account menu purges the session token and cached profile from your browser.
            </li>
            <li>
              <strong className="text-foreground">Local Storage Reset:</strong> Clearing browser site data permanently resets all local bookmarks and preferences.
            </li>
            <li>
              <strong className="text-foreground">Children&apos;s Privacy:</strong> The platform is not intended for use by unsupervised minors under 13 years of age. We do not knowingly collect personal information from children.
            </li>
            <li>
              <strong className="text-foreground">Policy Amendments:</strong> Revisions reflecting routing or architectural updates are documented with corresponding platform releases.
            </li>
          </ul>
        </section>

      </article>
    </main>
  );
}

export default PrivacyPolicyPage;
