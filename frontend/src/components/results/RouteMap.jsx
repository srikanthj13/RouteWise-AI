import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { useTheme } from "../../context/ThemeContext";
import { getAttractionCoordinates, getCityCoordinates } from "../../data/cityCoordinates.js";
import {
  getFlightRoute,
  getRoadRouteOSRM,
  getSpecificTrainRoute,
} from "../../services/corridorRouting.js";

// Haversine direct distance calculation in kilometers
export function calculateDistanceKm(coord1, coord2) {
  if (!coord1 || !coord2) return 0;
  const [lat1, lon1] = coord1;
  const [lat2, lon2] = coord2;
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

// Minimal POI Pin for Itinerary landmarks
function createPoiPin(isDark, number, label = "") {
  const bg = isDark ? "#27272A" : "#F4F4F5";
  const text = isDark ? "#FAFAFA" : "#09090B";
  const border = isDark ? "#52525B" : "#D4D4D8";

  return L.divIcon({
    className: "custom-leaflet-poi-marker",
    html: `
      <div style="display:flex; flex-direction:column; align-items:center; transform:translate(-50%, -50%);">
        <div style="
          background: ${bg};
          color: ${text};
          width: 20px;
          height: 20px;
          border-radius: 9999px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 6px rgba(0,0,0,0.25);
          border: 1.5px solid ${border};
          font-size: 10px;
          font-weight: 800;
          font-family: system-ui, sans-serif;
        ">
          ${number}
        </div>
      </div>
    `,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
    popupAnchor: [0, -12],
  });
}

function RouteMap({ source, destination, route, itinerary, availableRoutes = [] }) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const tileLayerRef = useRef(null);

  // Group available routes by transport mode
  const routesByMode = useMemo(() => {
    const groups = { train: [], flight: [], bus: [], multimodal: [] };
    availableRoutes.forEach((r) => {
      if (groups[r.mode]) {
        groups[r.mode].push(r);
      }
    });
    return groups;
  }, [availableRoutes]);

  // Determine active transport mode
  const [activeMode, setActiveMode] = useState(() => {
    if (route?.mode) return route.mode;
    if (routesByMode.train.length > 0) return "train";
    if (routesByMode.flight.length > 0) return "flight";
    if (routesByMode.bus.length > 0) return "bus";
    if (routesByMode.multimodal.length > 0) return "multimodal";
    return "train";
  });

  // Selected route option within the active mode
  const [selectedRouteId, setSelectedRouteId] = useState(route?.id || "");

  // Update selected route when activeMode changes
  useEffect(() => {
    const candidates = routesByMode[activeMode] || [];
    if (candidates.length > 0) {
      const match = candidates.find((r) => r.id === selectedRouteId);
      if (!match) {
        setSelectedRouteId(candidates[0].id);
      }
    }
  }, [activeMode, routesByMode, selectedRouteId]);

  // Sync if external route prop changes
  useEffect(() => {
    if (route?.id && route.mode) {
      setActiveMode(route.mode);
      setSelectedRouteId(route.id);
    }
  }, [route?.id, route?.mode]);

  const currentRoute = useMemo(() => {
    const candidates = routesByMode[activeMode] || [];
    const match = candidates.find((r) => r.id === selectedRouteId);
    if (match) return match;
    return candidates[0] || route;
  }, [activeMode, selectedRouteId, routesByMode, route]);

  const sourceCoords = useMemo(() => getCityCoordinates(source), [source]);
  const destCoords = useMemo(() => getCityCoordinates(destination), [destination]);
  const directDistanceKm = useMemo(() => calculateDistanceKm(sourceCoords, destCoords), [sourceCoords, destCoords]);

  // Road geometry state for OSRM
  const [roadGeometry, setRoadGeometry] = useState(null);
  const [isLoadingRoad, setIsLoadingRoad] = useState(false);
  const [roadError, setRoadError] = useState(null);
  const [poiCount, setPoiCount] = useState(0);

  // Fetch OSRM Road geometry when activeMode is "bus"
  useEffect(() => {
    if (activeMode !== "bus") return;
    if (!sourceCoords || !destCoords) return;

    let isCancelled = false;
    setIsLoadingRoad(true);
    setRoadError(null);

    getRoadRouteOSRM(sourceCoords, destCoords)
      .then((data) => {
        if (isCancelled) return;
        if (data && data.coordinates && data.coordinates.length > 0) {
          setRoadGeometry(data);
          setRoadError(null);
        } else {
          setRoadGeometry(null);
          setRoadError("Verified highway driving network geometry unavailable for this corridor.");
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setRoadGeometry(null);
          setRoadError("Road routing network service temporarily unavailable.");
        }
      })
      .finally(() => {
        if (!isCancelled) setIsLoadingRoad(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [activeMode, sourceCoords, destCoords]);

  // 1. Initialize Map Instance once using pure OpenStreetMap
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }
    if (mapContainerRef.current._leaflet_id) {
      delete mapContainerRef.current._leaflet_id;
    }

    const midLat = (sourceCoords[0] + destCoords[0]) / 2;
    const midLng = (sourceCoords[1] + destCoords[1]) / 2;

    const map = L.map(mapContainerRef.current, {
      center: [midLat, midLng],
      zoom: 6,
      minZoom: 3,
      maxZoom: 18,
      dragging: true,
      touchZoom: true,
      doubleClickZoom: true,
      scrollWheelZoom: false,
      zoomControl: true,
    });
    mapInstanceRef.current = map;

    // Standard OpenStreetMap Tiles (Zero API keys required)
    const osmUrl = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
    const tileLayer = L.tileLayer(osmUrl, {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    tileLayerRef.current = tileLayer;

    const timer = setTimeout(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      if (mapContainerRef.current && mapContainerRef.current._leaflet_id) {
        delete mapContainerRef.current._leaflet_id;
      }
    };
  }, [sourceCoords, destCoords]);

  // Resize listener
  useEffect(() => {
    function handleResize() {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize();
      }
    }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // 2. Resolve Mode-Specific Geometry & Stations
  const activeModeData = useMemo(() => {
    // ── A. TRAIN: Individual Train Accuracy with Verified Station Sequence ──
    if (activeMode === "train") {
      const trainNumber = currentRoute?.train_number || "";
      const trainName = currentRoute?.provider || "";
      const railData = getSpecificTrainRoute(trainNumber, source, destination, trainName);

      if (!railData) {
        return {
          status: "unavailable",
          reason: `Verified railway station sequence and track geometry unavailable for ${trainName || "this train"}.`,
          coordinates: [],
          stations: [],
          stops: [],
          type: "train",
        };
      }

      return {
        status: "ok",
        type: "train",
        trainName: railData.trainName,
        trainNumber: railData.trainNumber,
        coordinates: railData.coordinates,
        stations: railData.stations,
        stops: railData.stops,
        distanceKm: railData.distanceKm,
        durationMinutes: railData.durationMinutes || currentRoute?.duration_minutes,
      };
    }

    // ── B. FLIGHT: Great-Circle Orthodromic Geodesic Trajectory ──
    if (activeMode === "flight") {
      const flightData = getFlightRoute(source, destination);
      if (!flightData) {
        return {
          status: "unavailable",
          reason: `Direct flight trajectory unavailable. Ensure both ${source} and ${destination} host commercial passenger airports.`,
          coordinates: [],
          airports: [],
          type: "flight",
        };
      }
      return {
        status: "ok",
        type: "flight",
        coordinates: flightData.coordinates,
        srcAirport: flightData.srcAirport,
        destAirport: flightData.destAirport,
        waypoints: flightData.waypoints,
        distanceKm: directDistanceKm,
        durationMinutes: currentRoute?.duration_minutes || 55,
      };
    }

    // ── C. BUS / ROAD: OSRM Highway Road Network ──
    if (activeMode === "bus") {
      if (isLoadingRoad) {
        return {
          status: "loading",
          type: "bus",
          coordinates: [],
          stops: [],
        };
      }
      if (roadError || !roadGeometry) {
        return {
          status: "unavailable",
          reason: roadError || `Highway road network geometry unavailable between ${source} and ${destination}.`,
          coordinates: [],
          stops: [],
          type: "bus",
        };
      }
      return {
        status: "ok",
        type: "bus",
        coordinates: roadGeometry.coordinates,
        distanceKm: roadGeometry.distanceKm,
        durationMinutes: roadGeometry.durationMinutes || currentRoute?.duration_minutes,
      };
    }

    // ── D. MULTIMODAL: Stitched Connection ──
    if (activeMode === "multimodal") {
      if (!currentRoute?.segments || currentRoute.segments.length === 0) {
        return {
          status: "unavailable",
          reason: "Multimodal combo segments not configured for this corridor.",
          coordinates: [],
          stops: [],
          type: "multimodal",
        };
      }
      const segmentCoords = [sourceCoords];
      const transferStops = [];
      currentRoute.segments.forEach((seg, idx) => {
        const segDestCoords = getCityCoordinates(seg.destination);
        if (segDestCoords) {
          segmentCoords.push(segDestCoords);
          if (idx < currentRoute.segments.length - 1) {
            transferStops.push({
              name: seg.destination,
              coords: segDestCoords,
              mode: seg.mode,
            });
          }
        }
      });
      return {
        status: "ok",
        type: "multimodal",
        coordinates: segmentCoords,
        transferStops,
        distanceKm: directDistanceKm,
        durationMinutes: currentRoute?.duration_minutes,
      };
    }

    return { status: "unavailable", reason: "Mode unavailable", coordinates: [] };
  }, [activeMode, source, destination, directDistanceKm, sourceCoords, destCoords, roadGeometry, isLoadingRoad, roadError, currentRoute]);

  // 3. Render Leaflet Map Layers Based on Active Mode
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    // Remove existing layer group
    if (map._routeLayersGroup) {
      map.removeLayer(map._routeLayersGroup);
    }

    const layersGroup = L.layerGroup();
    map._routeLayersGroup = layersGroup;

    const allFeaturePoints = [];

    // Ensure origin and destination are included in camera framing
    allFeaturePoints.push(sourceCoords);
    allFeaturePoints.push(destCoords);

    // MODE-SPECIFIC RENDERING
    if (activeModeData.status === "ok" && activeModeData.coordinates.length > 0) {
      const lineColor = isDark ? "#FFFFFF" : "#09090B";

      // ── A. TRAIN: Individual Train Track Alignment & Intermediate Station Dots ──
      if (activeModeData.type === "train") {
        // Continuous railway track polyline
        const trackLine = L.polyline(activeModeData.coordinates, {
          color: lineColor,
          weight: 4,
          opacity: 0.95,
        });

        trackLine.bindTooltip(
          `<strong>${activeModeData.trainName || currentRoute?.provider}</strong><br/>Official Railway Track Route • ${activeModeData.distanceKm} km`,
          { sticky: true, className: isDark ? "dark-leaflet-tooltip" : "light-leaflet-tooltip" }
        );

        layersGroup.addLayer(trackLine);
        activeModeData.coordinates.forEach((pt) => allFeaturePoints.push(pt));

        // Display every intermediate station as a small dot with HOVER-ONLY tooltip
        if (activeModeData.stations && activeModeData.stations.length > 0) {
          activeModeData.stations.forEach((st, idx) => {
            const isTerminus = idx === 0 || idx === activeModeData.stations.length - 1;
            const isJunction = st.type === "junction";

            // Station Dot Marker (Clean, small dot with NO permanent text)
            const stationDot = L.circleMarker(st.coords, {
              radius: isTerminus ? 5 : isJunction ? 4 : 3,
              fillColor: isDark ? "#FFFFFF" : "#09090B",
              color: isDark ? "#000000" : "#FFFFFF",
              weight: isTerminus ? 2 : 1.5,
              opacity: 1,
              fillOpacity: 1,
            });

            // Tooltip appears ONLY when hovered
            stationDot.bindTooltip(
              `<strong>${st.name}</strong>${st.code ? ` (${st.code})` : ""}${
                isTerminus
                  ? `<br/><span style="color:#a1a1aa">${idx === 0 ? "Origin Station" : "Destination Station"}</span>`
                  : isJunction
                  ? `<br/><span style="color:#a1a1aa">Railway Junction</span>`
                  : ""
              }${st.halt ? `<br/><span style="color:#a1a1aa">Halt: ${st.halt}</span>` : ""}`,
              {
                direction: "top",
                offset: [0, -6],
                className: isDark ? "dark-leaflet-tooltip" : "light-leaflet-tooltip",
              }
            );

            // Subtle scale on hover
            stationDot.on("mouseover", () => {
              stationDot.setStyle({
                radius: isTerminus ? 7 : isJunction ? 6 : 5,
              });
            });

            stationDot.on("mouseout", () => {
              stationDot.setStyle({
                radius: isTerminus ? 5 : isJunction ? 4 : 3,
              });
            });

            layersGroup.addLayer(stationDot);
          });
        }
      }

      // ── B. FLIGHT: Great-Circle Orthodromic Geodesic Trajectory ──
      else if (activeModeData.type === "flight") {
        const flightArc = L.polyline(activeModeData.coordinates, {
          color: lineColor,
          weight: 3.5,
          dashArray: "8, 8",
          opacity: 0.9,
        });

        flightArc.bindTooltip(
          `<strong>${source} ➔ ${destination}</strong><br/>Great-Circle Airway Path • ${activeModeData.distanceKm} km<br/>${currentRoute?.provider || "Aviation Corridor"} • FL330`,
          { sticky: true, className: isDark ? "dark-leaflet-tooltip" : "light-leaflet-tooltip" }
        );

        layersGroup.addLayer(flightArc);
        activeModeData.coordinates.forEach((pt) => allFeaturePoints.push(pt));

        // Terminal Airport Dots with Hover Tooltips
        if (activeModeData.srcAirport) {
          const srcDot = L.circleMarker(activeModeData.srcAirport.coords, {
            radius: 5,
            fillColor: isDark ? "#FFFFFF" : "#09090B",
            color: isDark ? "#000000" : "#FFFFFF",
            weight: 2,
            opacity: 1,
            fillOpacity: 1,
          });
          srcDot.bindTooltip(
            `<strong>${activeModeData.srcAirport.name} (${activeModeData.srcAirport.code})</strong><br/><span style="color:#a1a1aa">Departure Airport</span>`,
            { direction: "top", offset: [0, -6], className: isDark ? "dark-leaflet-tooltip" : "light-leaflet-tooltip" }
          );
          layersGroup.addLayer(srcDot);
        }

        if (activeModeData.destAirport) {
          const destDot = L.circleMarker(activeModeData.destAirport.coords, {
            radius: 5,
            fillColor: isDark ? "#FFFFFF" : "#09090B",
            color: isDark ? "#000000" : "#FFFFFF",
            weight: 2,
            opacity: 1,
            fillOpacity: 1,
          });
          destDot.bindTooltip(
            `<strong>${activeModeData.destAirport.name} (${activeModeData.destAirport.code})</strong><br/><span style="color:#a1a1aa">Arrival Airport</span>`,
            { direction: "top", offset: [0, -6], className: isDark ? "dark-leaflet-tooltip" : "light-leaflet-tooltip" }
          );
          layersGroup.addLayer(destDot);
        }

        // Cruising Waypoint Dot
        if (activeModeData.waypoints && activeModeData.waypoints[1]) {
          const cruiseWp = activeModeData.waypoints[1];
          const cruiseDot = L.circleMarker(cruiseWp.coords, {
            radius: 3.5,
            fillColor: isDark ? "#FFFFFF" : "#09090B",
            color: isDark ? "#000000" : "#FFFFFF",
            weight: 1.5,
            opacity: 1,
            fillOpacity: 1,
          });
          cruiseDot.bindTooltip(
            `<strong>Cruising Flight Level 330 (~33,000 ft)</strong><br/><span style="color:#a1a1aa">Mid-corridor waypoint</span>`,
            { direction: "top", offset: [0, -6], className: isDark ? "dark-leaflet-tooltip" : "light-leaflet-tooltip" }
          );
          layersGroup.addLayer(cruiseDot);
        }
      }

      // ── C. BUS / ROAD: OSRM Highway Road Network ──
      else if (activeModeData.type === "bus") {
        const roadLine = L.polyline(activeModeData.coordinates, {
          color: lineColor,
          weight: 4.5,
          opacity: 0.9,
        });

        roadLine.bindTooltip(
          `<strong>${source} ➔ ${destination}</strong><br/>OSRM Highway Driving Route • ${activeModeData.distanceKm} km<br/>via ${currentRoute?.provider || "Intercity Coach"}`,
          { sticky: true, className: isDark ? "dark-leaflet-tooltip" : "light-leaflet-tooltip" }
        );

        layersGroup.addLayer(roadLine);
        activeModeData.coordinates.forEach((pt) => allFeaturePoints.push(pt));

        // Terminal Highway Dots with Hover Tooltips
        const startPoint = activeModeData.coordinates[0];
        const endPoint = activeModeData.coordinates[activeModeData.coordinates.length - 1];

        if (startPoint) {
          const startDot = L.circleMarker(startPoint, {
            radius: 5,
            fillColor: isDark ? "#FFFFFF" : "#09090B",
            color: isDark ? "#000000" : "#FFFFFF",
            weight: 2,
            opacity: 1,
            fillOpacity: 1,
          });
          startDot.bindTooltip(
            `<strong>${source} Bus Departure Stand</strong>`,
            { direction: "top", offset: [0, -6], className: isDark ? "dark-leaflet-tooltip" : "light-leaflet-tooltip" }
          );
          layersGroup.addLayer(startDot);
        }

        if (endPoint) {
          const endDot = L.circleMarker(endPoint, {
            radius: 5,
            fillColor: isDark ? "#FFFFFF" : "#09090B",
            color: isDark ? "#000000" : "#FFFFFF",
            weight: 2,
            opacity: 1,
            fillOpacity: 1,
          });
          endDot.bindTooltip(
            `<strong>${destination} Arrival Stand</strong>`,
            { direction: "top", offset: [0, -6], className: isDark ? "dark-leaflet-tooltip" : "light-leaflet-tooltip" }
          );
          layersGroup.addLayer(endDot);
        }
      }

      // ── D. MULTIMODAL: Stitched Connection ──
      else if (activeModeData.type === "multimodal") {
        const multiLine = L.polyline(activeModeData.coordinates, {
          color: lineColor,
          weight: 3.5,
          dashArray: "6, 6",
          opacity: 0.9,
        });

        multiLine.bindTooltip(
          `<strong>${source} ➔ ${destination}</strong><br/>Multimodal Smart Combo Leg<br/>via ${currentRoute?.provider}`,
          { sticky: true, className: isDark ? "dark-leaflet-tooltip" : "light-leaflet-tooltip" }
        );

        layersGroup.addLayer(multiLine);
        activeModeData.coordinates.forEach((pt) => allFeaturePoints.push(pt));

        if (activeModeData.transferStops) {
          activeModeData.transferStops.forEach((ts) => {
            const transferDot = L.circleMarker(ts.coords, {
              radius: 4.5,
              fillColor: isDark ? "#FFFFFF" : "#09090B",
              color: isDark ? "#000000" : "#FFFFFF",
              weight: 1.5,
              opacity: 1,
              fillOpacity: 1,
            });
            transferDot.bindTooltip(
              `<strong>Transfer Connection: ${ts.name}</strong><br/><span style="color:#a1a1aa">Change to ${ts.mode}</span>`,
              { direction: "top", offset: [0, -6], className: isDark ? "dark-leaflet-tooltip" : "light-leaflet-tooltip" }
            );
            layersGroup.addLayer(transferDot);
          });
        }
      }
    }

    // 4. Itinerary Landmark POI Pins (if available)
    let totalPois = 0;
    if (itinerary?.itinerary && itinerary.itinerary.length > 0) {
      itinerary.itinerary.forEach((dayPlan, dayIdx) => {
        const places = [
          { name: dayPlan.highlight, slot: "Anchor Highlight" },
          { name: dayPlan.morning?.split(".")[0], slot: "Morning Slot" },
          { name: dayPlan.afternoon?.split(".")[0], slot: "Afternoon Slot" },
          { name: dayPlan.evening?.split(".")[0], slot: "Evening Slot" },
        ].filter((p) => p.name && p.name.length < 50);

        const seen = new Set();
        places.forEach((p, pIdx) => {
          if (seen.has(p.name)) return;
          seen.add(p.name);
          totalPois++;

          const coords = getAttractionCoordinates(destination, p.name, dayIdx * 3 + pIdx);
          const pin = L.marker(coords, {
            icon: createPoiPin(isDark, dayPlan.day, p.name),
          }).bindPopup(`
            <div style="font-family: system-ui, sans-serif; padding: 4px; max-width: 220px; color: ${isDark ? "#FFFFFF" : "#09090B"};">
              <span style="font-size: 9px; font-weight: 800; text-transform: uppercase; border: 1px solid ${isDark ? "#52525B" : "#D4D4D8"}; padding: 1px 5px; border-radius: 4px;">Day ${dayPlan.day} • ${p.slot}</span>
              <h5 style="margin: 6px 0 2px 0; font-size: 13px; font-weight: 800;">${p.name}</h5>
              <p style="margin: 4px 0 0 0; font-size: 11px; color: ${isDark ? "#A1A1AA" : "#52525B"};">Part of your itinerary in ${destination}.</p>
            </div>
          `);
          layersGroup.addLayer(pin);
        });
      });
    }

    setPoiCount(totalPois);
    layersGroup.addTo(map);

    // Fit camera view cleanly to all feature points
    const timer = setTimeout(() => {
      if (mapInstanceRef.current && allFeaturePoints.length > 0) {
        mapInstanceRef.current.invalidateSize();
        const bounds = L.latLngBounds(allFeaturePoints);
        mapInstanceRef.current.fitBounds(bounds.pad(0.22));
      }
    }, 120);

    return () => clearTimeout(timer);
  }, [sourceCoords, destCoords, activeModeData, itinerary, isDark, source, destination, currentRoute, activeMode]);

  function handleFitRoute() {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.invalidateSize();
    const bounds = L.latLngBounds([sourceCoords, destCoords]);
    mapInstanceRef.current.fitBounds(bounds.pad(0.25));
  }

  function handleFocusDestination() {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.invalidateSize();
    mapInstanceRef.current.setView(destCoords, 12, { animate: true });
  }

  const modeTabs = [
    { id: "train", label: "Train", icon: "🚆", count: routesByMode.train.length },
    { id: "flight", label: "Flight", icon: "✈️", count: routesByMode.flight.length },
    { id: "bus", label: "Bus / Road", icon: "🚌", count: routesByMode.bus.length },
    { id: "multimodal", label: "Smart Combo", icon: "⚡", count: routesByMode.multimodal.length },
  ].filter((tab) => tab.count > 0);

  // Effective displayed duration and distance for current mode
  const displayedDuration = activeModeData.durationMinutes
    ? `${Math.floor(activeModeData.durationMinutes / 60)}h ${activeModeData.durationMinutes % 60}m`
    : currentRoute?.duration_minutes
    ? `${Math.floor(currentRoute.duration_minutes / 60)}h ${currentRoute.duration_minutes % 60}m`
    : "";

  const displayedDistance = activeModeData.distanceKm
    ? `${activeModeData.distanceKm} km`
    : `~${directDistanceKm} km`;

  const displayedProvider = activeModeData.trainName || currentRoute?.provider || `${activeMode.toUpperCase()} Corridor`;

  return (
    <div className="relative space-y-4">
      {/* Dark & Light Theme Styles for OpenStreetMap Leaflet Tiles, Tooltips & Popups */}
      <style>{`
        /* RouteWise AMOLED Dark Map Filter for Standard OpenStreetMap Tiles */
        html.dark .leaflet-tile-pane {
          filter: invert(100%) hue-rotate(180deg) brightness(85%) contrast(90%) grayscale(70%) !important;
        }
        /* Soft, polished grayscale filter for Light Mode */
        html:not(.dark) .leaflet-tile-pane {
          filter: grayscale(25%) contrast(105%) !important;
        }

        .dark-leaflet-tooltip, .light-leaflet-tooltip {
          font-family: system-ui, sans-serif !important;
          font-size: 11px !important;
          border-radius: 8px !important;
          padding: 6px 10px !important;
          box-shadow: 0 4px 14px rgba(0,0,0,0.3) !important;
        }
        .dark-leaflet-tooltip {
          background: #09090b !important;
          color: #fafafa !important;
          border: 1px solid #27272a !important;
        }
        .light-leaflet-tooltip {
          background: #ffffff !important;
          color: #09090b !important;
          border: 1px solid #e4e4e7 !important;
        }
        .leaflet-popup-content-wrapper {
          border-radius: 14px !important;
          box-shadow: 0 10px 30px rgba(0,0,0,0.25) !important;
          background: ${isDark ? "#121214" : "#ffffff"} !important;
          color: ${isDark ? "#fafafa" : "#09090b"} !important;
          border: 1px solid ${isDark ? "#27272a" : "#e4e4e7"} !important;
        }
        .leaflet-popup-tip {
          background: ${isDark ? "#121214" : "#ffffff"} !important;
        }
        .leaflet-container {
          background-color: ${isDark ? "#09090b" : "#f4f4f5"} !important;
          font-family: inherit !important;
        }

        /* RouteWise Monochrome Leaflet Zoom Controls */
        .leaflet-bar {
          border: 1px solid ${isDark ? "#27272a" : "#e4e4e7"} !important;
          border-radius: 10px !important;
          overflow: hidden !important;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15) !important;
        }
        .leaflet-bar a {
          background-color: ${isDark ? "#121214" : "#ffffff"} !important;
          color: ${isDark ? "#ffffff" : "#09090b"} !important;
          border-bottom: 1px solid ${isDark ? "#27272a" : "#e4e4e7"} !important;
          transition: background-color 0.15s ease;
        }
        .leaflet-bar a:hover {
          background-color: ${isDark ? "#27272a" : "#f4f4f5"} !important;
          color: ${isDark ? "#ffffff" : "#09090b"} !important;
        }
        .leaflet-control-attribution {
          background: ${isDark ? "rgba(9, 9, 11, 0.75)" : "rgba(255, 255, 255, 0.75)"} !important;
          color: ${isDark ? "#a1a1aa" : "#71717a"} !important;
          font-size: 10px !important;
          border-radius: 4px !important;
          padding: 2px 6px !important;
          backdrop-filter: blur(4px);
        }
        .leaflet-control-attribution a {
          color: ${isDark ? "#e4e4e7" : "#18181b"} !important;
          text-decoration: underline;
        }
      `}</style>

      {/* ── 1. MODE SELECTOR TABS & ROUTE VARIANT CONTROLS ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-sidebar-border">
        {/* Mode Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          {modeTabs.map((tab) => {
            const isActive = activeMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveMode(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "border border-sidebar-border bg-secondary/60 text-muted-foreground hover:bg-secondary hover:text-foreground"
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                    isActive
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-muted text-foreground"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Departure Variant Dropdown & Zoom Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {routesByMode[activeMode]?.length > 1 && (
            <select
              aria-label="Select departure route"
              value={selectedRouteId}
              onChange={(e) => setSelectedRouteId(e.target.value)}
              className="rounded-lg border border-sidebar-border bg-secondary px-2.5 py-1.5 font-mono text-xs text-foreground outline-none transition cursor-pointer hover:bg-secondary/80 focus-visible:ring-1 focus-visible:ring-ring"
            >
              {routesByMode[activeMode].map((r) => (
                <option key={r.id} value={r.id}>
                  {r.provider} ({Math.floor(r.duration_minutes / 60)}h {r.duration_minutes % 60}m)
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={handleFitRoute}
            className="rounded-lg border border-sidebar-border bg-secondary/80 px-3 py-1.5 font-mono text-xs font-semibold text-foreground transition hover:bg-secondary cursor-pointer"
          >
            Fit Route
          </button>
          <button
            type="button"
            onClick={handleFocusDestination}
            className="rounded-lg border border-primary bg-primary px-3 py-1.5 font-mono text-xs font-semibold text-primary-foreground shadow-xs transition hover:bg-primary/90 cursor-pointer"
          >
            Focus {destination} POIs
          </button>
        </div>
      </div>

      {/* ── 2. GRACEFUL UNAVAILABLE BANNER (IF MODE ROUTE GEOMETRY IS MISSING) ── */}
      {activeModeData.status === "unavailable" && (
        <div className="flex items-start gap-2.5 rounded-xl border border-sidebar-border bg-secondary/50 p-3.5 text-xs">
          <span className="font-mono font-bold text-muted-foreground">Notice:</span>
          <p className="text-muted-foreground font-medium">
            {activeModeData.reason}
          </p>
        </div>
      )}

      {/* Loading banner for OSRM */}
      {isLoadingRoad && (
        <div className="flex items-center gap-2 rounded-xl border border-sidebar-border bg-secondary/40 p-2.5 text-xs font-mono text-muted-foreground">
          <div className="size-3 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <span>Fetching highway road network geometry from OSRM...</span>
        </div>
      )}

      {/* ── 3. MAP SURFACE CANVAS ── */}
      <div className="relative overflow-hidden rounded-xl border border-sidebar-border">
        <div ref={mapContainerRef} className="h-[440px] sm:h-[500px] w-full z-10" />

        {/* Floating Route Details Badge (Source, Destination, Distance, Duration, Stops) */}
        <div className="pointer-events-none absolute top-3 right-3 z-[400] rounded-xl border border-sidebar-border bg-sidebar/95 p-3.5 shadow-lg backdrop-blur-md text-xs max-w-xs space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {activeMode === "flight" ? "Airway Distance" : activeMode === "train" ? "Rail Track Distance" : "Highway Distance"}
            </span>
            <span className="rounded-md bg-secondary px-2 py-0.5 font-mono text-[11px] font-bold text-foreground">
              {displayedDistance}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <span>{source}</span>
            <span className="text-muted-foreground">&rarr;</span>
            <span>{destination}</span>
          </div>

          <p className="font-semibold text-foreground text-xs truncate">
            {displayedProvider}
          </p>

          <div className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground pt-0.5 border-t border-sidebar-border">
            <span>{displayedDuration}</span>
            <span>&bull;</span>
            <span className="uppercase font-semibold text-foreground">{activeMode}</span>
            {activeMode === "train" && activeModeData.stops ? (
              <>
                <span>&bull;</span>
                <span>{activeModeData.stops.length} intermediate stops</span>
              </>
            ) : currentRoute?.stops !== undefined ? (
              <>
                <span>&bull;</span>
                <span>{currentRoute.stops === 0 ? "Non-stop" : `${currentRoute.stops} stops`}</span>
              </>
            ) : null}
          </div>
        </div>

        {/* Floating Map Legend Overlay */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] rounded-xl border border-sidebar-border bg-sidebar/95 p-2.5 shadow-lg backdrop-blur-md text-[11px] font-bold text-foreground flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            <span className="size-2 rounded-full bg-foreground" />
            <span>Route Path</span>
          </div>
          {activeMode === "train" && activeModeData.stops?.length > 0 && (
            <div className="flex items-center gap-1.5 border-l border-sidebar-border pl-3">
              <span className="size-2 rounded-xs bg-muted-foreground" />
              <span>{activeModeData.stops.length} Stations (Hover for Name)</span>
            </div>
          )}
          {poiCount > 0 && (
            <div className="flex items-center gap-1.5 border-l border-sidebar-border pl-3">
              <span className="flex h-4 w-4 items-center justify-center rounded-full border border-sidebar-border text-[10px] font-black">
                {poiCount}
              </span>
              <span>Itinerary Landmarks</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default RouteMap;
