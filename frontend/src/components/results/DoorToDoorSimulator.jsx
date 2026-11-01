import { useMemo, useState } from "react";

function formatMinutes(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function DoorToDoorSimulator({ source, destination, options = [] }) {
  // Reality Knobs
  const [hasLuggage, setHasLuggage] = useState(false);
  const [isRushHour, setIsRushHour] = useState(false);
  const [digiYatra, setDigiYatra] = useState(true);

  // Find best available route per mode
  const flightRoute = options.find((r) => r.mode === "flight");
  const trainRoute = options.find((r) => r.mode === "train");
  const busRoute = options.find((r) => r.mode === "bus");

  // Mode Computations
  const simulation = useMemo(() => {
    // 1. Flight calculation
    const baseFlightTime = flightRoute?.duration_minutes || 80;
    const airportCommuteSource = isRushHour ? 75 : 50;
    const airportSecurity = digiYatra ? 65 : 85;
    const luggageClaim = hasLuggage ? 35 : 15;
    const airportCommuteDest = isRushHour ? 70 : 45;
    const flightDoorToDoor =
      airportCommuteSource + airportSecurity + baseFlightTime + luggageClaim + airportCommuteDest;

    // 2. Train calculation
    const baseTrainTime = trainRoute?.duration_minutes || 280;
    const stationCommuteSource = isRushHour ? 35 : 25;
    const platformBuffer = 25;
    const stationExit = 15;
    const trainDoorToDoor =
      stationCommuteSource + platformBuffer + baseTrainTime + stationExit;

    // 3. Bus / Road calculation
    const baseBusTime = busRoute?.duration_minutes || 360;
    const busCommuteSource = 20;
    const busExit = 15;
    const busDoorToDoor = busCommuteSource + baseBusTime + busExit;

    // Determine verdict
    let verdict = "";
    let winner = "";
    let timeDifference = 0;

    if (flightRoute && trainRoute) {
      if (trainDoorToDoor <= flightDoorToDoor + 20) {
        winner = "train";
        timeDifference = flightDoorToDoor - trainDoorToDoor;
        verdict = `Train wins on Door-to-Door Reality! Although flight airtime is only ${formatMinutes(
          baseFlightTime
        )}, airport commuting, security screenings, and baggage claim make the railway ${
          timeDifference > 0
            ? `${formatMinutes(timeDifference)} faster`
            : "virtually identical in total time"
        } — with downtown station arrivals and uninterrupted connectivity.`;
      } else {
        winner = "flight";
        timeDifference = trainDoorToDoor - flightDoorToDoor;
        verdict = `Flight is the True Time Saver for this corridor. Even factoring in airport transit, baggage drop, and terminal security buffers, aviation saves ${formatMinutes(
          timeDifference
        )} door-to-door over surface railway.`;
      }
    } else if (trainRoute) {
      winner = "train";
      verdict = `Direct train provides downtown-to-downtown connectivity in ${formatMinutes(
        trainDoorToDoor
      )} door-to-door with zero peripheral airport transfer friction.`;
    } else {
      winner = "bus";
      verdict = `Highway surface coach provides continuous direct transport taking ${formatMinutes(
        busDoorToDoor
      )} door-to-door without airport security delays.`;
    }

    return {
      flight: {
        rawDuration: baseFlightTime,
        doorToDoor: flightDoorToDoor,
        segments: [
          { label: "Origin to Airport", mins: airportCommuteSource },
          { label: "Security & Gate", mins: airportSecurity },
          { label: "Airtime", mins: baseFlightTime },
          { label: "Deplane & Bags", mins: luggageClaim },
          { label: "Airport to Center", mins: airportCommuteDest }
        ],
        hassleScore: 68,
        hassleLabel: "High Friction",
        hassleDesc: "Liquid limitations, 2+ security screenings, boarding queues & airport highway buffer.",
        fare: flightRoute?.price || 4200
      },
      train: {
        rawDuration: baseTrainTime,
        doorToDoor: trainDoorToDoor,
        segments: [
          { label: "City to Station", mins: stationCommuteSource },
          { label: "Platform Buffer", mins: platformBuffer },
          { label: "Rail Time", mins: baseTrainTime },
          { label: "Station Exit", mins: stationExit }
        ],
        hassleScore: 22,
        hassleLabel: "Low Friction",
        hassleDesc: "Walk straight to coach, generous baggage allowance, center-of-city departure and arrival.",
        fare: trainRoute?.price || 1250
      },
      bus: {
        rawDuration: baseBusTime,
        doorToDoor: busDoorToDoor,
        segments: [
          { label: "City to ISBT", mins: busCommuteSource },
          { label: "Highway Transit", mins: baseBusTime },
          { label: "Drop-off & Exit", mins: busExit }
        ],
        hassleScore: 48,
        hassleLabel: "Moderate Friction",
        hassleDesc: "Sleeper berth comfort with highway toll stops and occasional road traffic variance.",
        fare: busRoute?.price || 650
      },
      verdict,
      winner
    };
  }, [flightRoute, trainRoute, busRoute, hasLuggage, isRushHour, digiYatra]);

  return (
    <div className="space-y-6">
      {/* Reality Knobs Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-sidebar-border">
        <span className="font-mono text-xs font-semibold text-muted-foreground">
          Door-to-Door Parameters:
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {/* Luggage Toggle */}
          <button
            type="button"
            onClick={() => setHasLuggage(!hasLuggage)}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer ${
              hasLuggage
                ? "bg-primary text-primary-foreground shadow-xs"
                : "border border-sidebar-border bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            <span>🧳</span>
            <span>Check-in Bags</span>
            <span className="text-[10px] opacity-70">({hasLuggage ? "+25m" : "Cabin"})</span>
          </button>

          {/* Rush Hour Toggle */}
          <button
            type="button"
            onClick={() => setIsRushHour(!isRushHour)}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer ${
              isRushHour
                ? "bg-primary text-primary-foreground shadow-xs"
                : "border border-sidebar-border bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            <span>🚦</span>
            <span>Peak Traffic</span>
            <span className="text-[10px] opacity-70">({isRushHour ? "+30m" : "Off-Peak"})</span>
          </button>

          {/* DigiYatra Toggle */}
          <button
            type="button"
            onClick={() => setDigiYatra(!digiYatra)}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer ${
              digiYatra
                ? "bg-primary text-primary-foreground shadow-xs"
                : "border border-sidebar-border bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground"
            }`}
          >
            <span>📱</span>
            <span>DigiYatra Fast Track</span>
          </button>
        </div>
      </div>

      {/* Comparison Grid */}
      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        {/* Flight Reality Card */}
        {flightRoute && (
          <div
            className={`rounded-2xl border p-5 transition ${
              simulation.winner === "flight"
                ? "border-neutral-950 bg-neutral-50/80 ring-1 ring-neutral-950 dark:border-white dark:bg-neutral-900/90 dark:ring-white/20 shadow-sm"
                : "border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-100 px-2.5 py-0.5 text-xs font-extrabold text-neutral-800 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                ✈️ Flight
              </span>
              <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400">
                Ticket: ~₹{simulation.flight.fare}
              </span>
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                  True Door-to-Door
                </p>
                <p className="text-2xl font-black text-neutral-950 dark:text-neutral-50 tracking-tight">
                  {formatMinutes(simulation.flight.doorToDoor)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                  Advertised In-Air
                </p>
                <p className="text-base font-extrabold text-neutral-600 dark:text-neutral-300">
                  {formatMinutes(simulation.flight.rawDuration)}
                </p>
              </div>
            </div>

            {/* Segment Timeline Bar */}
            <div className="mt-4 space-y-1.5">
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                {simulation.flight.segments.map((seg, i) => {
                  const pct = (seg.mins / simulation.flight.doorToDoor) * 100;
                  const bg = i % 2 === 0 ? "bg-neutral-900 dark:bg-white" : "bg-neutral-400 dark:bg-neutral-500";
                  return (
                    <div
                      key={i}
                      style={{ width: `${pct}%` }}
                      className={`${bg} transition-all duration-300`}
                      title={`${seg.label}: ${formatMinutes(seg.mins)}`}
                    />
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">
                {simulation.flight.segments.map((seg, i) => (
                  <span key={i}>
                    {seg.label}: <strong>{seg.mins}m</strong>
                  </span>
                ))}
              </div>
            </div>

            {/* Hassle Indicator */}
            <div className="mt-4 rounded-xl border border-neutral-100 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-900/60">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-neutral-700 dark:text-neutral-300">Friction Index:</span>
                <span className="font-black text-neutral-950 dark:text-neutral-50">
                  {simulation.flight.hassleScore}/100 ({simulation.flight.hassleLabel})
                </span>
              </div>
              <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                {simulation.flight.hassleDesc}
              </p>
            </div>
          </div>
        )}

        {/* Train Reality Card */}
        {trainRoute && (
          <div
            className={`rounded-2xl border p-5 transition ${
              simulation.winner === "train"
                ? "border-neutral-950 bg-neutral-50/80 ring-1 ring-neutral-950 dark:border-white dark:bg-neutral-900/90 dark:ring-white/20 shadow-sm"
                : "border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-100 px-2.5 py-0.5 text-xs font-extrabold text-neutral-800 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                🚂 Train
              </span>
              <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400">
                Ticket: ~₹{simulation.train.fare}
              </span>
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                  True Door-to-Door
                </p>
                <p className="text-2xl font-black text-neutral-950 dark:text-neutral-50 tracking-tight">
                  {formatMinutes(simulation.train.doorToDoor)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                  Station-to-Station
                </p>
                <p className="text-base font-extrabold text-neutral-600 dark:text-neutral-300">
                  {formatMinutes(simulation.train.rawDuration)}
                </p>
              </div>
            </div>

            {/* Segment Timeline Bar */}
            <div className="mt-4 space-y-1.5">
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                {simulation.train.segments.map((seg, i) => {
                  const pct = (seg.mins / simulation.train.doorToDoor) * 100;
                  const bg = i % 2 === 0 ? "bg-neutral-900 dark:bg-white" : "bg-neutral-400 dark:bg-neutral-500";
                  return (
                    <div
                      key={i}
                      style={{ width: `${pct}%` }}
                      className={`${bg} transition-all duration-300`}
                      title={`${seg.label}: ${formatMinutes(seg.mins)}`}
                    />
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">
                {simulation.train.segments.map((seg, i) => (
                  <span key={i}>
                    {seg.label}: <strong>{seg.mins}m</strong>
                  </span>
                ))}
              </div>
            </div>

            {/* Hassle Indicator */}
            <div className="mt-4 rounded-xl border border-neutral-100 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-900/60">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-neutral-700 dark:text-neutral-300">Friction Index:</span>
                <span className="font-black text-neutral-950 dark:text-neutral-50">
                  {simulation.train.hassleScore}/100 ({simulation.train.hassleLabel})
                </span>
              </div>
              <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                {simulation.train.hassleDesc}
              </p>
            </div>
          </div>
        )}

        {/* Bus / Highway Card */}
        {busRoute && (
          <div className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-950">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-100 px-2.5 py-0.5 text-xs font-extrabold text-neutral-800 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
                🚌 Coach / Bus
              </span>
              <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400">
                Ticket: ~₹{simulation.bus.fare}
              </span>
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                  True Door-to-Door
                </p>
                <p className="text-2xl font-black text-neutral-950 dark:text-neutral-50 tracking-tight">
                  {formatMinutes(simulation.bus.doorToDoor)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                  Highway Transit
                </p>
                <p className="text-base font-extrabold text-neutral-600 dark:text-neutral-300">
                  {formatMinutes(simulation.bus.rawDuration)}
                </p>
              </div>
            </div>

            {/* Segment Timeline Bar */}
            <div className="mt-4 space-y-1.5">
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700">
                {simulation.bus.segments.map((seg, i) => {
                  const pct = (seg.mins / simulation.bus.doorToDoor) * 100;
                  const bg = i % 2 === 0 ? "bg-neutral-900 dark:bg-white" : "bg-neutral-400 dark:bg-neutral-500";
                  return (
                    <div
                      key={i}
                      style={{ width: `${pct}%` }}
                      className={`${bg} transition-all duration-300`}
                      title={`${seg.label}: ${formatMinutes(seg.mins)}`}
                    />
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-[10px] font-semibold text-neutral-500 dark:text-neutral-400">
                {simulation.bus.segments.map((seg, i) => (
                  <span key={i}>
                    {seg.label}: <strong>{seg.mins}m</strong>
                  </span>
                ))}
              </div>
            </div>

            {/* Hassle Indicator */}
            <div className="mt-4 rounded-xl border border-neutral-100 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-neutral-900/60">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-neutral-700 dark:text-neutral-300">Friction Index:</span>
                <span className="font-black text-neutral-950 dark:text-neutral-50">
                  {simulation.bus.hassleScore}/100 ({simulation.bus.hassleLabel})
                </span>
              </div>
              <p className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 leading-snug">
                {simulation.bus.hassleDesc}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Simulator Verdict Banner */}
      <div className="mt-6 rounded-2xl border border-neutral-200 bg-neutral-50/70 p-4 sm:p-5 flex items-start gap-3.5 dark:border-neutral-800 dark:bg-neutral-900/50">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-neutral-950 text-white dark:bg-white dark:text-neutral-950 font-black text-sm">
          ⚖️
        </span>
        <div>
          <h4 className="text-xs font-black uppercase tracking-wider text-neutral-900 dark:text-neutral-100">
            RouteWise Reality Verdict: {source} &rarr; {destination}
          </h4>
          <p className="mt-1 text-xs font-semibold text-neutral-600 dark:text-neutral-300 leading-relaxed">
            {simulation.verdict}
          </p>
        </div>
      </div>
    </div>
  );
}

export default DoorToDoorSimulator;
