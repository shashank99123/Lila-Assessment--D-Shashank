# Architecture — Player Journey Visualization Tool

## Technology Stack

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Framework | React 18 + Vite | Component state model fits interconnected filter/map/timeline state; Vite gives fast HMR |
| Map rendering | Leaflet.js (`CRS.Simple`) | Flat pixel canvas instead of geo-projection; native zoom/pan; polyline/marker layer system |
| Heatmaps | leaflet.heat | WebGL density layer; lazy-loaded to keep initial bundle small |
| Styling | Plain CSS (variables) | No CSS-in-JS overhead; dark theme via `:root` variables, easy to maintain |
| Data ETL | Python + pyarrow + pandas | Parquet reading, timestamp normalization, coordinate passthrough, sampling |
| Monorepo | pnpm workspace | Shared tooling; separate `api-server` and `mockup-sandbox` siblings |

---

## Data Flow

```
.nakama-0 files (Apache Parquet)
    │
    ▼ scripts/convert/convert.py
    │  - reads all .nakama-0 files via pyarrow
    │  - maps event names → canonical types (move/kill/killed/…)
    │  - normalises timestamps to seconds-since-match-start
    │  - downsamples movement events (every Nth frame)
    │  - selects top-N matches per map by player count
    │
    ▼ public/data.json  (static asset, ~298 KB)
    │
    ▼ App.jsx — fetch() on mount
    │  useState: data, selectedMap, selectedMatch, selectedDate,
    │            showHumanPaths, showBotPaths, showEvents,
    │            showKillHeatmap, showMovementHeatmap,
    │            eventFilter, currentTime, isPlaying, playbackSpeed
    │
    ▼ useMemo: activeMatches → allPlayers
    │  filter by: map, match_id, date
    │
    ▼ useMemo: minTime, maxTime
    │  derived from allPlayers event timestamps
    │
    ├── Sidebar.jsx
    │     selects: map, match, date, eventFilter
    │     toggles: human/bot paths, events, heatmaps
    │
    ├── Timeline.jsx
    │     scrubs currentTime via requestAnimationFrame loop
    │     controls: play/pause/reset, speed (0.5×–4×)
    │
    └── MapView.jsx
          useEffect[players, currentTime, …]
            - clears old layers
            - filters player.events where timestamp ≤ currentTime
            - applies eventFilter (kills/loot/deaths/all)
            - applies opacity multiplier when isMultiMatch=true
            - draws: polylines (pathPane, z=420)
                     position dots (dotPane, z=450)
                     event circleMarkers (markerPane, z=600)
          useEffect[…heatmap deps]
            - lazily imports leaflet.heat
            - renders kill or movement heatLayer
```

---

## Coordinate Mapping

LILA BLACK uses a right-handed **Y-up world coordinate system** (common in Unreal/Unity):
- `x` = east/west
- `y` = elevation (ignored for 2D minimap)
- `z` = north/south

The minimap images use a **top-left pixel origin** (Y increases downward).

### Formula

```
u = (x - origin_x) / scale          # normalised 0–1 east/west
v = (z - origin_z) / scale          # normalised 0–1 north/south

pixel_x = u × image_width
pixel_y = (1 − v) × image_height    # flipped: world-north = image-top
```

`origin_x` and `origin_z` are the world coordinates at the bottom-left corner of the minimap. `scale` is the number of world units that span the full image width/height.

### Map configurations

| Map | scale | origin_x | origin_z | image W | image H |
|-----|-------|----------|----------|---------|---------|
| AmbroseValley | 900 | −370 | −473 | 4320 | 4320 |
| GrandRift | 581 | −290 | −290 | 2160 | 2158 |
| Lockdown | 1000 | −500 | −500 | 9000 | 9000 |

### Leaflet CRS.Simple

Leaflet's `CRS.Simple` treats `[lat, lng]` as `[y_pixel, x_pixel]`. The image overlay is placed at bounds `[[0, 0], [imageHeight, imageWidth]]`. Player world coordinates are converted to `[pixel_y, pixel_x]` by `worldToLatLng()` in `coordinateMapper.js`.

---

## Pane Z-ordering

Leaflet uses CSS `z-index` on named panes to control layer stacking:

| Pane | z-index | Contents |
|------|---------|----------|
| `tilePane` | 200 | (unused) |
| `overlayPane` | 400 | Heatmap layers |
| `pathPane` (custom) | 420 | Polylines (player paths) |
| `dotPane` (custom) | 450 | Position dots (current location) |
| `markerPane` | 600 | Event circleMarkers |
| `tooltipPane` | 650 | Leaflet tooltips |

---

## Assumptions

1. **Timestamps are relative seconds** — the converter normalises raw timestamps to seconds-since-first-event per match.
2. **All events trace the path** — `move` events form the polyline; non-move events are additionally drawn as markers. This gives the densest path possible from sampled data.
3. **`user_id` is numeric string → bot** — human players have UUID-format IDs; bots have integer-format IDs.
4. **Map images are served from `/public/maps/<mapkey>.png`** — matched by the lower-cased map key.
5. **Multi-match view is valid** — all matches with the same map key share the same coordinate space, so they can be overlaid safely.
6. **No server required** — all state is client-side; `data.json` is a static asset.

---

## Tradeoffs

| Decision | Rationale | Downside |
|----------|-----------|----------|
| Static `data.json` | Zero infra, instant load, works offline | Max practical size ~10 MB; large datasets need pagination |
| Leaflet over WebGL Canvas | Free zoom/pan, tooltip system, heatmap plugin | Slower than raw WebGL for 100k+ markers |
| Client-side filtering | No round-trips; instant response | Entire dataset loaded into memory on initial fetch |
| Separate Leaflet effects for paths vs heatmaps | Clearer invalidation logic | Two useEffect blocks to maintain |
| `key={mapName}` on MapView | Forces remount on map change, avoiding stale Leaflet state | Brief flash when switching maps |
| Lazy leaflet.heat import | Keeps initial bundle ~30 KB smaller | ~50 ms delay on first heatmap toggle |
| Local React state (no Zustand/Redux) | Simple, colocated, traceable | Would need a store for multi-panel or multi-tab dashboards |
