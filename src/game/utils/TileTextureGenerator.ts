import Phaser from "phaser";
import {
  TILE_WIDTH,
  TILE_HEIGHT,
  COLORS,
  CHARACTER_RADIUS,
} from "../constants";

/**
 * Draws an isometric diamond (top face) at the given offset.
 */
function drawDiamond(
  gfx: Phaser.GameObjects.Graphics,
  ox: number,
  oy: number,
  color: number
): void {
  const hw = TILE_WIDTH / 2;
  const hh = TILE_HEIGHT / 2;

  gfx.fillStyle(color);
  gfx.beginPath();
  gfx.moveTo(ox + hw, oy);
  gfx.lineTo(ox + TILE_WIDTH, oy + hh);
  gfx.lineTo(ox + hw, oy + TILE_HEIGHT);
  gfx.lineTo(ox, oy + hh);
  gfx.closePath();
  gfx.fillPath();
}

/**
 * Draws an isometric block (diamond top + left/right side faces) for raised tiles.
 */
function drawBlock(
  gfx: Phaser.GameObjects.Graphics,
  ox: number,
  oy: number,
  topColor: number,
  sideColor: number,
  height: number
): void {
  const hw = TILE_WIDTH / 2;
  const hh = TILE_HEIGHT / 2;

  // Left face
  gfx.fillStyle(sideColor);
  gfx.beginPath();
  gfx.moveTo(ox, oy + hh);
  gfx.lineTo(ox + hw, oy + TILE_HEIGHT);
  gfx.lineTo(ox + hw, oy + TILE_HEIGHT + height);
  gfx.lineTo(ox, oy + hh + height);
  gfx.closePath();
  gfx.fillPath();

  // Right face
  gfx.fillStyle(Phaser.Display.Color.IntegerToColor(sideColor).darken(15).color);
  gfx.beginPath();
  gfx.moveTo(ox + TILE_WIDTH, oy + hh);
  gfx.lineTo(ox + hw, oy + TILE_HEIGHT);
  gfx.lineTo(ox + hw, oy + TILE_HEIGHT + height);
  gfx.lineTo(ox + TILE_WIDTH, oy + hh + height);
  gfx.closePath();
  gfx.fillPath();

  // Top face
  drawDiamond(gfx, ox, oy, topColor);
}

/**
 * Generates a horizontal strip texture containing 4 isometric tiles:
 * [floor, alt-floor, wall, desk]
 *
 * Each tile occupies TILE_WIDTH x (TILE_HEIGHT + extra height for blocks).
 */
export function generateTileTextures(scene: Phaser.Scene): void {
  const blockHeight = 12;
  const frameH = TILE_HEIGHT + blockHeight;
  const gfx = scene.add.graphics();

  // Tile 0: Floor
  drawDiamond(gfx, 0, blockHeight, COLORS.FLOOR);

  // Tile 1: Alt floor (checkerboard)
  drawDiamond(gfx, TILE_WIDTH, blockHeight, COLORS.FLOOR_ALT);

  // Tile 2: Wall (raised block)
  drawBlock(gfx, TILE_WIDTH * 2, 0, COLORS.WALL_TOP, COLORS.WALL_SHADOW, blockHeight);

  // Tile 3: Desk (raised block, shorter)
  drawBlock(gfx, TILE_WIDTH * 3, 4, COLORS.DESK_TOP, COLORS.DESK_SHADOW, blockHeight - 4);

  gfx.generateTexture("tiles", TILE_WIDTH * 4, frameH);
  gfx.destroy();

  // Add frames for each tile in the strip
  const tex = scene.textures.get("tiles");
  for (let i = 0; i < 4; i++) {
    tex.add(i, 0, i * TILE_WIDTH, 0, TILE_WIDTH, frameH);
  }
}

/**
 * Generates a simple circle texture for the character.
 */
export function generateCharacterTexture(scene: Phaser.Scene): void {
  const size = CHARACTER_RADIUS * 2 + 4;
  const cx = size / 2;
  const cy = size / 2;
  const gfx = scene.add.graphics();

  // Shadow ellipse
  gfx.fillStyle(0x000000, 0.3);
  gfx.fillEllipse(cx, cy + 4, CHARACTER_RADIUS * 2, CHARACTER_RADIUS);

  // Body circle
  gfx.fillStyle(COLORS.CHARACTER);
  gfx.fillCircle(cx, cy - 2, CHARACTER_RADIUS);

  // Outline
  gfx.lineStyle(2, COLORS.CHARACTER_OUTLINE);
  gfx.strokeCircle(cx, cy - 2, CHARACTER_RADIUS);

  // Highlight
  gfx.fillStyle(0xffffff, 0.3);
  gfx.fillCircle(cx - 3, cy - 6, 4);

  gfx.generateTexture("character", size, size);
  gfx.destroy();
}
