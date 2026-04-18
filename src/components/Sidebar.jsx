import { useMemo } from "react";
import { MAP_CONFIGS } from "../utils/coordinateMapper.js";

function mapLabel(name) {
  const key = (name || "").toLowerCase();
  return MAP_CONFIGS[key]?.label || name;
}

const EVENT_FILTERS = [
  { value: "",        label: "All Events"  },
  { value: "kills",   label: "Kills only"  },
  { value: "loot",    label: "Loot only"   },
  { value: "deaths",  label: "Deaths only" },
];

export default function Sidebar({
  data,
  selectedMap,
  onMapChange,
  selectedMatch,
  onMatchChange,
  selectedDate,
  onDateChange,
  showKillHeatmap,
  onToggleKillHeatmap,
  showMovementHeatmap,
  onToggleMovementHeatmap,
  showHumanPaths,
  onToggleHumanPaths,
  showBotPaths,
  onToggleBotPaths,
  showEvents,
  onToggleEvents,
  eventFilter,
  onEventFilterChange,
}) {
  const maps = useMemo(() => {
    if (!data) return [];
    return [...new Set(data.matches.map((m) => m.map))].sort();
  }, [data]);

  const matches = useMemo(() => {
    if (!data) return [];
    return data.matches.filter((m) => !selectedMap || m.map === selectedMap);
  }, [data, selectedMap]);

  const dates = useMemo(() => {
    if (!data) return [];
    const filtered = data.matches.filter((m) => !selectedMap || m.map === selectedMap);
    return [...new Set(filtered.map((m) => m.date).filter(Boolean))].sort();
  }, [data, selectedMap]);

  return (
    <aside className="sidebar">
      {/* Header */}
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0" />
            <path d="M12 8v4l2.5 2.5" />
          </svg>
          <span>Player Journey</span>
        </div>
        <p className="sidebar-subtitle">LILA BLACK · Level Analytics</p>
      </div>

      {/* Filters */}
      <div className="sidebar-section">
        <h3 className="sidebar-section-title">Filters</h3>

        <div className="filter-group">
          <label className="filter-label">Map</label>
          <select className="filter-select" value={selectedMap} onChange={(e) => onMapChange(e.target.value)}>
            <option value="">All Maps</option>
            {maps.map((map) => (
              <option key={map} value={map}>{mapLabel(map)}</option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label className="filter-label">Match</label>
          <select className="filter-select" value={selectedMatch} onChange={(e) => onMatchChange(e.target.value)}>
            <option value="">— All Matches —</option>
            {matches.map((match) => {
              const h = match.players.filter((p) => !p.is_bot).length;
              const b = match.players.filter((p) =>  p.is_bot).length;
              const id = match.match_id.slice(0, 8);
              const dur = match.duration ? `${Math.round(match.duration / 60)}m` : "?";
              return (
                <option key={match.match_id} value={match.match_id}>
                  {id}… · {h}H {b}B · {dur}
                </option>
              );
            })}
          </select>
        </div>

        {dates.length > 1 && (
          <div className="filter-group">
            <label className="filter-label">Date</label>
            <select className="filter-select" value={selectedDate} onChange={(e) => onDateChange(e.target.value)}>
              <option value="">All Dates</option>
              {dates.map((date) => (
                <option key={date} value={date}>{date}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Visibility */}
      <div className="sidebar-section">
        <h3 className="sidebar-section-title">Visibility</h3>

        <ToggleRow
          color="var(--accent-blue)"
          label="Human Paths"
          active={showHumanPaths}
          onToggle={onToggleHumanPaths}
        />
        <ToggleRow
          color="var(--accent-gray)"
          label="Bot Paths"
          active={showBotPaths}
          onToggle={onToggleBotPaths}
        />
        <ToggleRow
          label="Event Markers"
          active={showEvents}
          onToggle={onToggleEvents}
        />
      </div>

      {/* Event filter */}
      {showEvents && (
        <div className="sidebar-section">
          <h3 className="sidebar-section-title">Show Events</h3>
          <div className="event-filter-grid">
            {EVENT_FILTERS.map(({ value, label }) => (
              <button
                key={value}
                className={`event-filter-btn ${eventFilter === value ? "active" : ""}`}
                onClick={() => onEventFilterChange(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Heatmaps */}
      <div className="sidebar-section">
        <h3 className="sidebar-section-title">Heatmaps</h3>
        <ToggleRow
          color="var(--accent-red)"
          label="Kill Heatmap"
          active={showKillHeatmap}
          onToggle={onToggleKillHeatmap}
        />
        <ToggleRow
          color="var(--accent-blue-light)"
          label="Movement Heatmap"
          active={showMovementHeatmap}
          onToggle={onToggleMovementHeatmap}
        />
      </div>

      {/* Footer hint */}
      <div className="sidebar-footer">
        <p>Feb 10–14, 2026 · 45 matches · 3 maps</p>
      </div>
    </aside>
  );
}

function ToggleRow({ label, color, active, onToggle }) {
  return (
    <label className="toggle-row">
      <span className="toggle-label">
        {color && (
          <span className="toggle-indicator" style={{ background: color }} />
        )}
        {label}
      </span>
      <button
        className={`toggle-btn ${active ? "active" : ""}`}
        onClick={onToggle}
        aria-pressed={active}
      >
        {active ? "On" : "Off"}
      </button>
    </label>
  );
}
