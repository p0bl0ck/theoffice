// Isometric tile dimensions (2:1 ratio)
export const TILE_WIDTH = 64;
export const TILE_HEIGHT = 32;

// Map dimensions in tiles
export const MAP_WIDTH = 20;
export const MAP_HEIGHT = 20;

// Tile indices in the tileset strip
export const TILE = {
  FLOOR: 0,
  FLOOR_ALT: 1,
  WALL: 2,
  DESK: 3,
} as const;

// Walkable tile indices
export const WALKABLE_TILES = new Set<number>([TILE.FLOOR, TILE.FLOOR_ALT]);

// Camera
export const CAMERA_MIN_ZOOM = 0.5;
export const CAMERA_MAX_ZOOM = 2.0;
export const CAMERA_ZOOM_STEP = 0.1;

// Character
export const CHARACTER_SPEED = 150; // pixels per second (used to calc tween duration)
export const CHARACTER_RADIUS = 10;

// Colors
export const COLORS = {
  FLOOR: 0x8b9dc3,
  FLOOR_ALT: 0x7b8db3,
  FLOOR_SHADOW: 0x6b7da3,
  FLOOR_ALT_SHADOW: 0x5b6d93,
  WALL: 0x4a4a6a,
  WALL_SHADOW: 0x3a3a5a,
  WALL_TOP: 0x5a5a7a,
  DESK: 0xc4956a,
  DESK_SHADOW: 0xa47550,
  DESK_TOP: 0xd4a57a,
  CHARACTER: 0x44cc88,
  CHARACTER_OUTLINE: 0x228866,
} as const;
