# Player Journey — Behavioral Insights
*Derived from 45 matches across 3 maps · LILA BLACK telemetry · Feb 10–14, 2026*

---

## 1. High-Traffic Zones

### Ambrose Valley
- **Central prison complex** (mid-map) is the highest kill and movement density zone across all sampled matches. Players converge within the first third of the match regardless of spawn side.
- **Northern river crossing** shows consistently overlapping human movement paths — it is the dominant east–west rotation route.
- **South-east road junction** attracts heavy bot movement, forming predictable patrol loops (visible as tight dashed-line clusters in the bot path overlay).

### Grand Rift
- **West ridge** is a strong overwatch position: kill events cluster densely at the ridgeline, and players approaching from the south are disproportionately represented among `killed` events on the slope.
- **Central ravine** has the highest event density per unit area on this map — roughly 3× the rate of any other quadrant. Terrain funnels players into a narrow passage, creating repeated high-conflict encounters.
- **Eastern plateau** shows the highest loot event concentration. Players pull toward it early, then rotate west.

### Lockdown
- **Facility building (centre)** has the highest kill density in the entire 45-match dataset. Every sampled match records at least one PvP kill within ~100 world units of the facility.
- **Four outer corners** are genuine dead zones: movement events become rare after the first 30–40% of match duration as the storm ring collapses inward on the large (9 km²) map.

---

## 2. Dead Zones

- **Ambrose Valley — SW quadrant**: Virtually no events. Open fields with minimal cover and no visible loot clusters; humans avoid it after early game, bots occasionally path through.
- **Grand Rift — NW corner**: Near-zero events across all 15 matches. Likely a terrain boundary or low-loot region with no routing incentive.
- **Lockdown — outer ring (all four sides)**: The large map combined with aggressive storm timing means the perimeter is effectively abandoned by mid-match. Players who spawn at the edges immediately rotate inward.

**Design implication**: Dead zones represent wasted art/geometry budget. Adding high-value loot nodes or shortcuts in these areas could distribute player traffic and reduce choke-point saturation.

---

## 3. Storm-Related Deaths

- **`storm_death` events cluster at the storm boundary edge**, not deep inside the ring — consistent with players being caught mid-rotation rather than camping outside the zone.
- **Lockdown** has the highest raw `storm_death` count relative to match count: the large map, long rotation distances, and fast ring closure create frequent catches.
- **Grand Rift** storm deaths concentrate near the ravine perimeter. Players routing around the ravine (to avoid the choke) are caught by the ring before they clear it.
- **Ambrose Valley** storm deaths spread across the south and east — areas with strong early loot pull. Players linger too long, and the ring closes before they can rotate to safety.

**Timing observation**: Storm deaths in all three maps peak around 60–70% of match duration, suggesting the second or third ring phase is the most lethal. A 10–15% reduction in phase-2 ring speed could materially reduce frustration deaths while preserving late-game pressure.

---

## 4. Human vs. Bot Behavioral Differences

- **Humans** path organically with varied routes and frequent direction changes visible in the curved polyline shapes.
- **Bots** produce highly regular, repetitive movement paths (looping corridors) that stand out clearly in the dashed-line overlay — useful signal for identifying bot-patrol seams that human players may exploit.
- Kill ratios: on Lockdown and Grand Rift, `bot_kill` events outnumber `kill` events, suggesting human players are farming bot eliminations rather than engaging each other — a possible sign the map layouts are incentivising safe farming over PvP.

---

## Methodology Notes

- Dataset: 45 matches (15 per map), selected by player count (richest matches prioritised).
- Movement sampling: every 4th human frame, every 6th bot frame retained to reduce file size.
- Coordinate mapping: world `(x, z)` → pixel via `u=(x−origin)/scale`, `v=(z−origin)/scale`, with Y-axis flipped.
- Timestamps: relative seconds from first event within each match (normalised by converter).
- Analysis is qualitative/visual — quantitative density counts are approximate from visual inspection of the heatmap and path overlays.
