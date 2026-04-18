import { useEffect, useRef, useMemo, useCallback } from "react";
import { worldToLatLng, getMapConfig, getImageBounds } from "../utils/coordinateMapper.js";

// ── Path styles ────────────────────────────────────────────────────────────────
const HUMAN_PATH = { color: "#60a5fa", weight: 3, dashArray: null,    lineJoin: "round", lineCap: "round" };
const BOT_PATH   = { color: "#cbd5e1", weight: 2, dashArray: "5, 5",  lineJoin: "round", lineCap: "butt"  };

// ── Event marker styles ────────────────────────────────────────────────────────
const EVENT_STYLE = {
  kill:        { fillColor: "#ef4444", color: "#fca5a5", weight: 1.5, radius: 6 },
  killed:      { fillColor: "#1f2937", color: "#6b7280", weight: 1.5, radius: 5 },
  bot_kill:    { fillColor: "#f97316", color: "#fed7aa", weight: 1.5, radius: 6 },
  bot_killed:  { fillColor: "#6b7280", color: "#9ca3af", weight: 1.5, radius: 5 },
  storm_death: { fillColor: "#a855f7", color: "#d8b4fe", weight: 1.5, radius: 6 },
  loot:        { fillColor: "#eab308", color: "#fde047", weight: 1,   radius: 5 },
};

const EVENT_LABEL = {
  kill:        "Kill (PvP)",
  killed:      "Killed (PvP)",
  bot_kill:    "Bot Kill",
  bot_killed:  "Killed by Bot",
  storm_death: "Storm Death",
  loot:        "Loot",
};

// Which event_types each filter shows
const FILTER_TYPES = {
  kills:  new Set(["kill", "bot_kill"]),
  loot:   new Set(["loot"]),
  deaths: new Set(["killed", "bot_killed", "storm_death"]),
};

// Pane z-indices: heatmap (overlayPane=400) < pathPane < dotPane < markerPane(600)
const PANE_Z = { pathPane: 420, dotPane: 450 };

export default function MapView({
  mapName,
  players,
  currentTime,
  showKillHeatmap,
  showMovementHeatmap,
  showHumanPaths,
  showBotPaths,
  showEvents,
  isMultiMatch,
  eventFilter,
}) {
  const containerRef = useRef(null);
  const mapRef       = useRef(null);
  const LRef         = useRef(null);
  const pathsRef     = useRef([]);
  const markersRef   = useRef([]);
  const killHeatRef  = useRef(null);
  const moveHeatRef  = useRef(null);

  const config      = useMemo(() => getMapConfig(mapName), [mapName]);
  const imageBounds = useMemo(() => getImageBounds(config), [config]);
  const toLLng      = useCallback((x, z) => worldToLatLng(x, z, config), [config]);

  // Opacity multiplier — reduce when showing many matches to avoid clutter
  const opacity = isMultiMatch ? 0.4 : 1;

  // ─── Init map + custom panes ──────────────────────────────────────────────
  useEffect(() => {
    if (mapRef.current || !containerRef.current) return;
    let destroyed = false;

    (async () => {
      const L = await import("leaflet");
      await import("leaflet/dist/leaflet.css");
      if (destroyed) return;
      LRef.current = L;

      const map = L.map(containerRef.current, {
        crs: L.CRS.Simple, minZoom: -3, maxZoom: 4, zoomSnap: 0.25,
        attributionControl: false, zoomControl: true,
      });
      mapRef.current = map;

      // pathPane sits above heatmap, below markerPane
      const pp = map.createPane("pathPane");
      pp.style.zIndex = PANE_Z.pathPane;
      pp.style.pointerEvents = "none";

      const dp = map.createPane("dotPane");
      dp.style.zIndex = PANE_Z.dotPane;

      L.imageOverlay(config.image, imageBounds, { opacity: 1, crossOrigin: true, interactive: false }).addTo(map);
      map.fitBounds(imageBounds, { padding: [0, 0] });
    })();

    return () => {
      destroyed = true;
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; }
      LRef.current = null;
      pathsRef.current = []; markersRef.current = [];
      killHeatRef.current = null; moveHeatRef.current = null;
    };
  }, []);

  // ─── Paths + event markers ────────────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    const L   = LRef.current;
    if (!map || !L || !players) return;

    // Clear old layers
    pathsRef.current.forEach(l  => { try { map.removeLayer(l); } catch (_) {} });
    markersRef.current.forEach(l => { try { map.removeLayer(l); } catch (_) {} });
    pathsRef.current = []; markersRef.current = [];

    const allowedTypes = eventFilter ? FILTER_TYPES[eventFilter] : null;

    // Draw bots first so humans render on top
    const sorted = [
      ...players.filter((p) =>  p.is_bot),
      ...players.filter((p) => !p.is_bot),
    ];

    sorted.forEach((player) => {
      const isBot    = player.is_bot;
      const drawPath = isBot ? showBotPaths : showHumanPaths;

      const visible = [...player.events]
        .sort((a, b) => a.timestamp - b.timestamp)
        .filter((e) => e.timestamp <= currentTime);

      if (visible.length === 0) return;

      // ── Path ─────────────────────────────────────────────────────────────
      if (drawPath && visible.length > 1) {
        const latLngs  = visible.map((e) => toLLng(e.x, e.z));
        const baseStyle = isBot ? BOT_PATH : HUMAN_PATH;

        const polyline = L.polyline(latLngs, {
          ...baseStyle,
          opacity: (isBot ? 0.45 : 0.95) * opacity,
          pane: "pathPane",
        }).addTo(map);
        pathsRef.current.push(polyline);

        // Current-position dot
        const last = visible[visible.length - 1];
        const dot  = L.circleMarker(toLLng(last.x, last.z), {
          pane:        "dotPane",
          radius:      isBot ? 4 : 6,
          fillColor:   isBot ? "#cbd5e1" : "#60a5fa",
          fillOpacity: (isBot ? 0.7 : 1) * opacity,
          color:       "#ffffff",
          weight:      isBot ? 1 : 2,
          opacity:     opacity,
        });
        dot.bindTooltip(
          `<b>${player.player_id}</b><br>${isBot ? "Bot" : "Human"} · ${last.timestamp.toFixed(1)}s`,
          { className: "map-tooltip", direction: "top" }
        );
        dot.addTo(map);
        markersRef.current.push(dot);
      }

      // ── Event markers ─────────────────────────────────────────────────────
      if (showEvents) {
        visible.forEach((ev) => {
          const style = EVENT_STYLE[ev.event_type];
          if (!style) return;                                              // skip "move"
          if (allowedTypes && !allowedTypes.has(ev.event_type)) return;   // filter

          const marker = L.circleMarker(toLLng(ev.x, ev.z), {
            ...style,
            fillOpacity: 0.88 * opacity,
            opacity:     opacity,
            pane:        "markerPane",
          });

          const label = EVENT_LABEL[ev.event_type] || ev.event_type;
          marker.bindTooltip(
            `<div class="tip-inner">
              <div class="tip-type">${label}</div>
              <div class="tip-row"><span class="tip-key">Player</span><span class="tip-val">${player.player_id}</span></div>
              <div class="tip-row"><span class="tip-key">Time</span><span class="tip-val">${ev.timestamp.toFixed(1)}s</span></div>
              <div class="tip-row"><span class="tip-key">Pos</span><span class="tip-val">${ev.x.toFixed(0)}, ${ev.z.toFixed(0)}</span></div>
            </div>`,
            { className: "map-tooltip", direction: "top", sticky: false }
          );
          marker.addTo(map);
          markersRef.current.push(marker);
        });
      }
    });
  }, [players, currentTime, showHumanPaths, showBotPaths, showEvents, toLLng, opacity, eventFilter]);

  // ─── Heatmaps ────────────────────────────────────────────────────────────
  useEffect(() => {
    const map = mapRef.current;
    const L   = LRef.current;
    if (!map || !L || !players) return;

    if (killHeatRef.current) { try { map.removeLayer(killHeatRef.current); } catch (_) {} killHeatRef.current = null; }
    if (moveHeatRef.current) { try { map.removeLayer(moveHeatRef.current); } catch (_) {} moveHeatRef.current = null; }
    if (!showKillHeatmap && !showMovementHeatmap) return;

    (async () => {
      try { await import("leaflet.heat"); } catch { return; }
      if (!L.heatLayer) return;

      const allVisible = players.flatMap((p) => p.events.filter((e) => e.timestamp <= currentTime));

      if (showKillHeatmap) {
        const pts = allVisible
          .filter((e) => e.event_type === "kill" || e.event_type === "bot_kill")
          .map((e) => { const [lat, lng] = toLLng(e.x, e.z); return [lat, lng, 1]; });
        if (pts.length > 0) {
          killHeatRef.current = L.heatLayer(pts, {
            radius:   Math.round(config.width / 45),
            blur:     Math.round(config.width / 70),
            maxZoom:  4,
            gradient: { 0: "#fef9c3", 0.3: "#fbbf24", 0.65: "#ef4444", 1: "#7f1d1d" },
          }).addTo(map);
        }
      }

      if (showMovementHeatmap) {
        const pts = allVisible
          .filter((e) => e.event_type === "move")
          .map((e) => { const [lat, lng] = toLLng(e.x, e.z); return [lat, lng, 0.35]; });
        if (pts.length > 0) {
          moveHeatRef.current = L.heatLayer(pts, {
            radius:   Math.round(config.width / 55),
            blur:     Math.round(config.width / 90),
            maxZoom:  4,
            gradient: { 0: "#eff6ff", 0.35: "#93c5fd", 0.7: "#2563eb", 1: "#1e3a8a" },
          }).addTo(map);
        }
      }
    })();
  }, [players, currentTime, showKillHeatmap, showMovementHeatmap, toLLng, config.width]);

  return (
    <div className="map-wrapper">
      <div ref={containerRef} className="map-container" />
    </div>
  );
}
