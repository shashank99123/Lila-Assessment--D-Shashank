import { useState, useEffect, useMemo, useCallback } from "react";
import MapView from "./components/MapView.jsx";
import Sidebar from "./components/Sidebar.jsx";
import Timeline from "./components/Timeline.jsx";
import Legend from "./components/Legend.jsx";
import { getMapConfig } from "./utils/coordinateMapper.js";
import "./app.css";

export default function App() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  // Filters
  const [selectedMap,   setSelectedMap]   = useState("");
  const [selectedMatch, setSelectedMatch] = useState("");
  const [selectedDate,  setSelectedDate]  = useState("");

  // Display toggles
  const [showHumanPaths,       setShowHumanPaths]       = useState(true);
  const [showBotPaths,         setShowBotPaths]          = useState(true);
  const [showEvents,           setShowEvents]            = useState(true);
  const [showKillHeatmap,      setShowKillHeatmap]       = useState(false);
  const [showMovementHeatmap,  setShowMovementHeatmap]   = useState(false);

  // Event-type filter: "" = all, "kills" | "loot" | "deaths"
  const [eventFilter, setEventFilter] = useState("");

  // Timeline
  const [currentTime,    setCurrentTime]   = useState(0);
  const [isPlaying,      setIsPlaying]     = useState(false);
  const [playbackSpeed,  setPlaybackSpeed] = useState(1);

  // Load data and auto-select first match
  useEffect(() => {
    const url = `${import.meta.env.BASE_URL}data.json`;
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((json) => {
        setData(json);
        // Auto-select the first match so the view is immediately useful
        if (json.matches?.length > 0) {
          setSelectedMatch(json.matches[0].match_id);
        }
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, []);

  // true when no specific match is pinned
  const isMultiMatch = !selectedMatch;

  // Active matches after applying filters
  const activeMatches = useMemo(() => {
    if (!data) return [];
    return data.matches.filter((match) => {
      if (selectedMap   && match.map      !== selectedMap)   return false;
      if (selectedMatch && match.match_id !== selectedMatch) return false;
      if (selectedDate  && match.date     !== selectedDate)  return false;
      return true;
    });
  }, [data, selectedMap, selectedMatch, selectedDate]);

  // Map shown (from first active match)
  const currentMapName = useMemo(() => {
    if (activeMatches.length > 0) return activeMatches[0].map;
    if (selectedMap) return selectedMap;
    return "ambrosevalley";
  }, [activeMatches, selectedMap]);

  // All players from active matches (memoised)
  const allPlayers = useMemo(
    () => activeMatches.flatMap((m) => m.players),
    [activeMatches]
  );

  // Time range
  const { minTime, maxTime } = useMemo(() => {
    const timestamps = allPlayers.flatMap((p) => p.events.map((e) => e.timestamp));
    if (timestamps.length === 0) return { minTime: 0, maxTime: 300 };
    return { minTime: Math.min(...timestamps), maxTime: Math.max(...timestamps) };
  }, [allPlayers]);

  // Reset timeline when data changes
  useEffect(() => {
    setCurrentTime(minTime);
    setIsPlaying(false);
  }, [minTime, activeMatches.length]);

  const handlePlayPause = useCallback(() => setIsPlaying((v) => !v), []);

  const handleMapChange = useCallback((v) => {
    setSelectedMap(v);
    setSelectedMatch("");
    setSelectedDate("");
  }, []);

  const handleMatchChange = useCallback((v) => {
    setSelectedMatch(v);
    setCurrentTime(0);
    setIsPlaying(false);
  }, []);

  // Live stats (only events up to currentTime)
  const stats = useMemo(() => {
    const events = allPlayers.flatMap((p) =>
      p.events.filter((e) => e.timestamp <= currentTime)
    );
    return {
      players: allPlayers.length,
      humans:  allPlayers.filter((p) => !p.is_bot).length,
      bots:    allPlayers.filter((p) =>  p.is_bot).length,
      kills:   events.filter((e) => e.event_type === "kill" || e.event_type === "bot_kill").length,
      deaths:  events.filter((e) => ["killed", "bot_killed", "storm_death"].includes(e.event_type)).length,
      loot:    events.filter((e) => e.event_type === "loot").length,
    };
  }, [allPlayers, currentTime]);

  // ── Loading / error states ────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
        <p>Loading match data…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="loading-screen">
        <div className="error-icon">!</div>
        <p className="error-text">Failed to load data: {error}</p>
        <p className="error-hint">Make sure /public/data.json exists.</p>
      </div>
    );
  }

  if (!data || data.matches.length === 0) {
    return (
      <div className="loading-screen">
        <p>No match data found.</p>
      </div>
    );
  }

  const isEmpty = allPlayers.length === 0;

  return (
    <div className="app">
      <Sidebar
        data={data}
        selectedMap={selectedMap}
        onMapChange={handleMapChange}
        selectedMatch={selectedMatch}
        onMatchChange={handleMatchChange}
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        showKillHeatmap={showKillHeatmap}
        onToggleKillHeatmap={() => setShowKillHeatmap((v) => !v)}
        showMovementHeatmap={showMovementHeatmap}
        onToggleMovementHeatmap={() => setShowMovementHeatmap((v) => !v)}
        showHumanPaths={showHumanPaths}
        onToggleHumanPaths={() => setShowHumanPaths((v) => !v)}
        showBotPaths={showBotPaths}
        onToggleBotPaths={() => setShowBotPaths((v) => !v)}
        showEvents={showEvents}
        onToggleEvents={() => setShowEvents((v) => !v)}
        eventFilter={eventFilter}
        onEventFilterChange={setEventFilter}
      />

      <div className="main-area">
        {/* ── Top bar ── */}
        <div className="top-bar">
          <div className="top-bar-left">
            <div className="stat-chip">
              <span className="stat-value">{stats.players}</span>
              <span className="stat-label">Players</span>
            </div>
            <div className="stat-chip">
              <span className="stat-value human-color">{stats.humans}</span>
              <span className="stat-label">Humans</span>
            </div>
            <div className="stat-chip">
              <span className="stat-value bot-color">{stats.bots}</span>
              <span className="stat-label">Bots</span>
            </div>
            <div className="stat-divider" />
            <div className="stat-chip">
              <span className="stat-value kill-color">{stats.kills}</span>
              <span className="stat-label">Kills</span>
            </div>
            <div className="stat-chip">
              <span className="stat-value">{stats.deaths}</span>
              <span className="stat-label">Deaths</span>
            </div>
            <div className="stat-chip">
              <span className="stat-value loot-color">{stats.loot}</span>
              <span className="stat-label">Loot</span>
            </div>
          </div>

          <Timeline
            minTime={minTime}
            maxTime={maxTime}
            currentTime={currentTime}
            onTimeChange={setCurrentTime}
            isPlaying={isPlaying}
            onPlayPause={handlePlayPause}
            playbackSpeed={playbackSpeed}
            onSpeedChange={setPlaybackSpeed}
          />

          <div className="top-bar-right">
            <span className="map-badge">{getMapConfig(currentMapName).label}</span>
            <span className="match-count">
              {activeMatches.length} match{activeMatches.length !== 1 ? "es" : ""}
            </span>
          </div>
        </div>

        {/* ── Map area ── */}
        <div className="content-area">
          {isEmpty ? (
            <div className="empty-state">
              <div className="empty-icon">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              </div>
              <h2>No data for this filter</h2>
              <p>Try a different map, match, or date selection.</p>
            </div>
          ) : (
            <>
              {isMultiMatch && (
                <div className="multi-match-hint">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" /><path d="M12 8v4m0 4h.01" />
                  </svg>
                  Showing all matches — select a single match for a cleaner view
                </div>
              )}
              <MapView
                key={currentMapName}
                mapName={currentMapName}
                players={allPlayers}
                currentTime={currentTime}
                showKillHeatmap={showKillHeatmap}
                showMovementHeatmap={showMovementHeatmap}
                showHumanPaths={showHumanPaths}
                showBotPaths={showBotPaths}
                showEvents={showEvents}
                isMultiMatch={isMultiMatch}
                eventFilter={eventFilter}
              />
            </>
          )}

          <Legend />
        </div>
      </div>
    </div>
  );
}
