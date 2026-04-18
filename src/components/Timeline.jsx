import { useRef, useEffect, useCallback } from "react";

/**
 * Timeline component — scrubber slider + play/pause controls.
 */
export default function Timeline({
  minTime,
  maxTime,
  currentTime,
  onTimeChange,
  isPlaying,
  onPlayPause,
  playbackSpeed,
  onSpeedChange,
}) {
  const animationRef = useRef(null);
  const lastTimestampRef = useRef(null);

  // Animation loop for playback
  const tick = useCallback(
    (timestamp) => {
      if (!lastTimestampRef.current) {
        lastTimestampRef.current = timestamp;
      }
      const elapsed = (timestamp - lastTimestampRef.current) / 1000; // seconds
      lastTimestampRef.current = timestamp;

      onTimeChange((prev) => {
        const next = prev + elapsed * playbackSpeed;
        if (next >= maxTime) {
          return maxTime;
        }
        return next;
      });

      animationRef.current = requestAnimationFrame(tick);
    },
    [playbackSpeed, maxTime, onTimeChange]
  );

  useEffect(() => {
    if (isPlaying) {
      lastTimestampRef.current = null;
      animationRef.current = requestAnimationFrame(tick);
    } else {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
        lastTimestampRef.current = null;
      }
    }
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying, tick]);

  // Stop at end
  useEffect(() => {
    if (currentTime >= maxTime && isPlaying) {
      onPlayPause();
    }
  }, [currentTime, maxTime, isPlaying, onPlayPause]);

  const handleSliderChange = (e) => {
    onTimeChange(Number(e.target.value));
  };

  const pct = maxTime > minTime
    ? ((currentTime - minTime) / (maxTime - minTime)) * 100
    : 0;

  const formatTime = (t) => {
    const s = Math.round(t);
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return m > 0 ? `${m}m ${sec}s` : `${sec}s`;
  };

  const handleRestart = () => {
    onTimeChange(minTime);
  };

  return (
    <div className="timeline">
      <div className="timeline-controls">
        <button
          className="timeline-btn"
          onClick={handleRestart}
          title="Restart"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>

        <button
          className="timeline-btn play-btn"
          onClick={onPlayPause}
          title={isPlaying ? "Pause" : "Play"}
        >
          {isPlaying ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="4" width="4" height="16" />
              <rect x="14" y="4" width="4" height="16" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5,3 19,12 5,21" />
            </svg>
          )}
        </button>

        <div className="timeline-time">
          <span className="timeline-current">{formatTime(currentTime)}</span>
          <span className="timeline-sep">/</span>
          <span className="timeline-max">{formatTime(maxTime)}</span>
        </div>
      </div>

      <div className="timeline-slider-wrapper">
        <div className="slider-track">
          <div
            className="slider-fill"
            style={{ width: `${pct}%` }}
          />
        </div>
        <input
          type="range"
          className="timeline-slider"
          min={minTime}
          max={maxTime}
          step={0.5}
          value={currentTime}
          onChange={handleSliderChange}
        />
      </div>

      <div className="timeline-speed">
        <span className="speed-label">Speed</span>
        {[0.5, 1, 2, 4].map((s) => (
          <button
            key={s}
            className={`speed-btn ${playbackSpeed === s ? "active" : ""}`}
            onClick={() => onSpeedChange(s)}
          >
            {s}x
          </button>
        ))}
      </div>
    </div>
  );
}
