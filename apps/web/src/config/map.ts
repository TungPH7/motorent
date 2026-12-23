/** OpenStreetMap's standard tile server, the map's only third-party origin (CSP `img-src`). */
export const OSM_TILE_ORIGIN = 'https://tile.openstreetmap.org';
/** A tile's address with `{z}`, `{x}` and `{y}` to be replaced. */
export const OSM_TILE_URL = `${OSM_TILE_ORIGIN}/{z}/{x}/{y}.png`;
/** Where the licence of the map data is explained; the credit line links to it. */
export const OSM_COPYRIGHT_URL = 'https://www.openstreetmap.org/copyright';

/** A tile's side in pixels. */
export const TILE_SIZE = 256;
/** The map's drawing space; the box scales to its column and keeps this ratio. */
export const MAP_VIEW = { width: 640, height: 400 } as const;
/** A distance circle bigger than this on the picture makes the zoom go one level out. */
export const MAP_CIRCLE_MAX_RADIUS_PX = 160;
/** The pin's radius in the drawing space. */
export const MAP_PIN_RADIUS_PX = 9;
/** Web Mercator's latitude limit: past it the projection runs to infinity. */
export const MAP_MAX_LATITUDE = 85.05112878;
/** Keeps a tile edge that falls exactly on the view's edge from counting its neighbour. */
export const TILE_EDGE_EPSILON = 1e-9;
/** The earth's circumference at the equator, in metres (Web Mercator). */
export const EARTH_CIRCUMFERENCE_M = 40_075_016.686;

/** Tiles load when the map is this close to the screen (and the guest has interacted). */
export const MAP_LOAD_MARGIN = '200px';
/** A sharper canvas for dense screens, up to this ratio. */
export const MAP_MAX_PIXEL_RATIO = 2;
/** What the tile server may be told about the page. */
export const MAP_TILE_REFERRER_POLICY = 'strict-origin-when-cross-origin';
