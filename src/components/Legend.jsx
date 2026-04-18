export default function Legend() {
  return (
    <div className="legend">
      <div className="legend-title">Legend</div>

      <div className="legend-section">
        <div className="legend-section-label">Paths</div>

        <div className="legend-item">
          <svg width="32" height="10" style={{ flexShrink: 0 }}>
            <line
              x1="0" y1="5" x2="32" y2="5"
              stroke="#60a5fa"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
          Human
        </div>

        <div className="legend-item">
          <svg width="32" height="10" style={{ flexShrink: 0 }}>
            <line
              x1="0" y1="5" x2="32" y2="5"
              stroke="#cbd5e1"
              strokeWidth="2"
              strokeDasharray="5, 5"
              strokeOpacity="0.7"
              strokeLinecap="butt"
            />
          </svg>
          Bot
        </div>
      </div>

      <div className="legend-section">
        <div className="legend-section-label">Combat Events</div>
        <div className="legend-item">
          <span className="legend-dot" style={{ background: "#ef4444" }} />
          Kill (PvP)
        </div>
        <div className="legend-item">
          <span className="legend-dot" style={{ background: "#1f2937", border: "1.5px solid #6b7280" }} />
          Killed (PvP)
        </div>
        <div className="legend-item">
          <span className="legend-dot" style={{ background: "#f97316" }} />
          Bot Kill
        </div>
        <div className="legend-item">
          <span className="legend-dot" style={{ background: "#6b7280" }} />
          Killed by Bot
        </div>
        <div className="legend-item">
          <span className="legend-dot" style={{ background: "#a855f7" }} />
          Storm Death
        </div>
      </div>

      <div className="legend-section">
        <div className="legend-section-label">Other Events</div>
        <div className="legend-item">
          <span className="legend-dot" style={{ background: "#eab308" }} />
          Loot
        </div>
      </div>
    </div>
  );
}
