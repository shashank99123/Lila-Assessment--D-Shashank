/**
 * Converts world-space game coordinates to Leaflet pixel coordinates.
 *
 * LILA BLACK uses a 3D coordinate system where:
 *   - x = east/west on the map
 *   - y = elevation (height) — NOT used for 2D minimap
 *   - z = north/south on the map
 *
 * Formula from game data README:
 *   u = (x - origin_x) / scale           → 0 to 1 (horizontal)
 *   v = (z - origin_z) / scale           → 0 to 1 (vertical)
 *   pixel_x = u * image_width
 *   pixel_y = (1 - v) * image_height     ← Y flipped (image origin is top-left)
 *
 * Leaflet CRS.Simple treats coordinates as [lat, lng] = [pixel_y, pixel_x].
 *
 * @param {number} x - World X coordinate
 * @param {number} z - World Z coordinate (horizontal axis in the game)
 * @param {object} config - Map config with scale, origin, and image dimensions
 * @returns {[number, number]} [lat, lng] for Leaflet
 */
export function worldToLatLng(x, z, config) {
  const { scale, origin_x, origin_z, width, height } = config;

  const u = (x - origin_x) / scale;
  const v = (z - origin_z) / scale;

  const px = u * width;
  const py = (1 - v) * height;

  return [py, px]; // Leaflet [lat=row, lng=col]
}

/**
 * Map configurations — one entry per map name.
 * Coordinate mapping parameters from the game's minimap specification.
 *
 * Formula: u = (x - origin_x) / scale, v = (z - origin_z) / scale
 *          pixel_x = u * width, pixel_y = (1 - v) * height
 */
export const MAP_CONFIGS = {
  ambrosevalley: {
    image: "/maps/ambrosevalley.png",
    label: "Ambrose Valley",
    scale: 900,
    origin_x: -370,
    origin_z: -473,
    width: 4320,
    height: 4320,
  },
  grandrift: {
    image: "/maps/grandrift.png",
    label: "Grand Rift",
    scale: 581,
    origin_x: -290,
    origin_z: -290,
    width: 2160,
    height: 2158,
  },
  lockdown: {
    image: "/maps/lockdown.jpg",
    label: "Lockdown",
    scale: 1000,
    origin_x: -500,
    origin_z: -500,
    width: 9000,
    height: 9000,
  },
};

/**
 * Returns the config for the given map name (case-insensitive).
 * Falls back to a generic config if unknown.
 */
export function getMapConfig(mapName) {
  const key = (mapName || "").toLowerCase().replace(/\s+/g, "");
  return (
    MAP_CONFIGS[key] || {
      image: `/maps/${mapName}.png`,
      label: mapName,
      scale: 900,
      origin_x: -370,
      origin_z: -473,
      width: 4320,
      height: 4320,
    }
  );
}

/**
 * Returns Leaflet image bounds for a given config.
 * Format: [[top-left lat, top-left lng], [bottom-right lat, bottom-right lng]]
 * In CRS.Simple: [[0, 0], [height, width]]
 */
export function getImageBounds(config) {
  return [
    [0, 0],
    [config.height, config.width],
  ];
}
