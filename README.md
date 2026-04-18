# Player Journey Visualization Tool

A production-ready dark-theme dashboard for game level designers to visualize player movement, combat events, and behavioral patterns on LILA BLACK game minimaps using real telemetry data.

Live Demo : https://shashankassessment.netlify.app/
## Features

- **Interactive minimap** — Leaflet.js with CRS.Simple for pixel-accurate game-coordinate rendering
- **Player paths** — Solid bright-blue lines for humans, dashed gray for bots; each drawn in z-order layers
- **Event markers** — Color-coded circles: kills (red), bot kills (orange), deaths (dark), loot (yellow), storm deaths (purple); rich tooltips with player ID, event type, and timestamp
- **Heatmaps** — Kill density (warm red) and movement density (cool blue) overlays; loaded lazily
- **Timeline playback** — Scrub or animate through match time; Play/Pause/Reset; speed 0.5x–4x
- **Filters** — Map, match, and date selectors; event-type filter (All / Kills / Loot / Deaths only)
- **Visibility toggles** — Human paths, bot paths, event markers, kill heatmap, movement heatmap
- **Multi-match view** — "All Matches" mode with reduced opacity and informational banner

## Project Structure

```
artifacts/player-journey/
  src/
    App.jsx                 — Root component; state management; filter orchestration
    app.css                 — Dark theme (CSS variables + component rules)
    components/
      MapView.jsx           — Leaflet map: paths, markers, heatmaps, pane z-ordering
      Sidebar.jsx           — Filter controls and display toggles
      Timeline.jsx          — Scrubber + play/pause/reset + speed buttons
      Legend.jsx            — Visual color key
    utils/
      coordinateMapper.js   — World (x,z) → Leaflet pixel coordinate conversion
  public/
    data.json               — 45 matches, 4,681 events across 3 maps
    maps/                   — Minimap PNGs: ambrosevalley.png, grandrift.png, lockdown.png
  ARCHITECTURE.md           — Data flow, coordinate mapping, assumptions, tradeoffs
  INSIGHTS.md               — Behavioral findings from LILA BLACK telemetry

scripts/
  convert/
    convert.py              — Converts .nakama-0 (Parquet) files → data.json
```

## Setup

Requires Node.js 18+ and pnpm. This project lives inside a pnpm workspace.

```bash
# From workspace root
pnpm install

# Run the visualization tool
pnpm --filter @workspace/player-journey run dev
```

The app is served at the port set by `$PORT` (default: see workflow config).

## Converting Raw Telemetry

Raw LILA BLACK data comes as `.nakama-0` files (Apache Parquet format).

```bash
# Install Python dependencies
pip install pandas pyarrow

# Run the converter — point at the player_data folder
python3 scripts/convert/convert.py \
  --data /path/to/player_data \
  --out artifacts/player-journey/public/data.json \
  --matches-per-map 15 \
  --move-step-human 4 \
  --move-step-bot 6
```

### Converter options

| Flag | Default | Description |
|------|---------|-------------|
| `--data` | required | Path to `player_data/` folder containing `February_*` day subdirectories |
| `--out` | `artifacts/player-journey/public/data.json` | Output path |
| `--matches-per-map` | `15` | Max matches to include per map (sorted by player count) |
| `--move-step-human` | `4` | Keep every Nth human movement event (reduce file size) |
| `--move-step-bot` | `6` | Keep every Nth bot movement event |

## data.json Format

```json
{
  "matches": [
    {
      "match_id": "uuid-string",
      "map": "ambrosevalley",
      "date": "2026-02-10",
      "duration": 300,
      "players": [
        {
          "player_id": "uuid-or-numeric-string",
          "is_bot": false,
          "events": [
            { "x": -120.5, "z": 88.3, "event_type": "move",  "timestamp": 0.0 },
            { "x": -118.0, "z": 91.1, "event_type": "kill",  "timestamp": 0.3 }
          ]
        }
      ]
    }
  ]
}
```

**Coordinate axes:** `x` = east/west, `z` = north/south, `y` = elevation (not used for 2D minimap).

### Supported event_type values

| Value | Description | Marker Color |
|-------|-------------|--------------|
| `move` | Movement sample (path point, no marker) | — |
| `kill` | Human killed a human | Red |
| `killed` | Human was killed by a human | Dark gray |
| `bot_kill` | Human killed a bot | Orange |
| `bot_killed` | Human was killed by a bot | Medium gray |
| `storm_death` | Player died to the storm ring | Purple |
| `loot` | Player picked up an item | Yellow |

## Supported Maps

| Map key | Display name | Image | World scale |
|---------|-------------|-------|-------------|
| `ambrosevalley` | Ambrose Valley | 4320×4320 px | 900 units / image |
| `grandrift` | Grand Rift | 2160×2158 px | 581 units / image |
| `lockdown` | Lockdown | 9000×9000 px | 1000 units / image |

To add a new map, add an entry to `MAP_CONFIGS` in `src/utils/coordinateMapper.js` and place the PNG in `public/maps/`.
