import { Link } from "react-router-dom";
import {
  Bookmark,
  Calendar,
  Clock,
  ExternalLink,
  Plus,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "../context/AuthContext";
import { formatCurrency } from "../utils/formatCurrency";
import { formatDuration } from "../utils/formatDuration";
import { handleExternalLinkClick } from "@/platform/externalLinks";

function SavedTripsPage() {
  const { savedTrips, deleteSavedTrip, loading, user } = useAuth();
  const profileName = user?.display_name || user?.name;

  return (
    <main className="min-h-screen w-full px-4 sm:px-6 lg:px-8 pt-20 pb-12 bg-transparent transition-colors duration-300 flex flex-col justify-center items-center">
      <div className="w-full max-w-5xl 2xl:max-w-6xl mx-auto my-auto flex flex-col justify-center space-y-4">
        {/* Top Action Bar */}
        <div className="flex justify-between items-center w-full px-1">
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-muted-foreground">
            {profileName ? `${profileName}'s Saved Journeys` : "Your Saved Journeys"}
          </span>
          <Link to="/booking">
            <Button
              type="button"
              variant="default"
              size="sm"
              className="text-xs sm:text-sm font-semibold shrink-0 cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Plan New</span>
            </Button>
          </Link>
        </div>

        {/* Saved Trips Container: Translucent glass styling matching Booking & Profile forms */}
        <div className="w-full rounded-3xl border border-neutral-200/60 bg-white/65 p-8 sm:p-12 lg:p-16 backdrop-blur-2xl transition-colors duration-300 dark:border-white/10 dark:bg-black/55 shadow-[0_30px_80px_rgba(0,0,0,0.06)] dark:shadow-[0_30px_90px_rgba(0,0,0,0.7)]">
          {loading ? (
            /* Loading state */
            <div className="flex min-h-64 flex-col items-center justify-center text-center">
              <div className="size-8 rounded-full border-2 border-neutral-400 border-t-foreground animate-spin mb-3" />
              <p className="text-sm font-medium text-muted-foreground">
                Loading your saved journeys...
              </p>
            </div>
          ) : !savedTrips || savedTrips.length === 0 ? (
            /* Empty State */
            <div className="flex min-h-64 flex-col items-center justify-center text-center">
              <Bookmark className="size-9 text-muted-foreground mb-3" strokeWidth={1.5} />
              <p className="text-base font-semibold text-foreground">
                No saved journeys yet
              </p>
              <p className="mt-1 text-xs sm:text-sm text-muted-foreground max-w-sm">
                Search routes or synthesize custom itineraries on the Booking page and click "Save" to store them in this profile&apos;s encrypted vault.
              </p>
              <div className="mt-4">
                <Link to="/booking">
                  <Button variant="outline" size="sm" className="cursor-pointer">
                    <span>Explore Corridors</span>
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            /* Saved Trips Grid */
            <div className="grid gap-5 sm:grid-cols-2">
              {savedTrips.map((trip) => (
                <article
                  key={trip.id}
                  className="rounded-2xl border border-neutral-200/60 bg-white/50 p-6 transition hover:bg-white/70 dark:border-white/10 dark:bg-neutral-900/40 dark:hover:bg-neutral-900/60 backdrop-blur-md flex flex-col justify-between space-y-4 shadow-2xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-sidebar-border bg-background/80 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-foreground">
                          {trip.type === "itinerary"
                            ? "Itinerary"
                            : trip.type === "budget"
                            ? trip.tier || "Budget"
                            : trip.mode || "Route"}
                        </span>
                        {trip.saved_at && (
                          <span className="flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
                            <Calendar className="size-3" />
                            <span>
                              {new Date(trip.saved_at).toLocaleDateString([], {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </span>
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => deleteSavedTrip(trip.id)}
                        className="rounded-lg p-1.5 text-muted-foreground hover:bg-background hover:text-foreground transition cursor-pointer"
                        title="Remove from saved trips"
                        aria-label="Remove trip"
                      >
                        <Trash2 className="size-4" strokeWidth={1.8} />
                      </button>
                    </div>

                    <h3 className="text-base font-bold text-foreground leading-snug tracking-tight">
                      {trip.title}
                    </h3>

                    {trip.type === "itinerary" ? (
                      <p className="text-xs sm:text-sm text-muted-foreground line-clamp-3 leading-relaxed font-sans">
                        {trip.summary}
                      </p>
                    ) : trip.type === "budget" ? (
                      <div className="flex items-center justify-between pt-3 border-t border-sidebar-border/60 text-xs sm:text-sm">
                        <span className="font-mono text-muted-foreground">
                          {trip.days ? `${trip.days} Days` : "Budget"}
                          {trip.travelers ? ` • ${trip.travelers} Traveler${trip.travelers > 1 ? "s" : ""}` : ""}
                        </span>
                        <span className="font-mono text-base font-bold text-foreground">
                          {trip.total_cost ? formatCurrency(trip.total_cost, "INR") : ""}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between pt-3 border-t border-sidebar-border/60 text-xs sm:text-sm">
                        <span className="flex items-center gap-1.5 font-mono text-muted-foreground">
                          <Clock className="size-3.5" />
                          <span>
                            {trip.duration_minutes
                              ? formatDuration(trip.duration_minutes)
                              : "Duration N/A"}
                          </span>
                        </span>
                        <span className="font-mono text-base font-bold text-foreground">
                          {trip.price ? formatCurrency(trip.price, "INR") : ""}
                        </span>
                      </div>
                    )}
                  </div>

                  {trip.booking_url && (
                    <div className="pt-3 border-t border-sidebar-border">
                      <a
                        href={trip.booking_url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => handleExternalLinkClick(e, trip.booking_url)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground hover:underline underline-offset-4"
                      >
                        <span>Open Booking Portal</span>
                        <ExternalLink className="size-3.5 text-muted-foreground" />
                      </a>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export default SavedTripsPage;
