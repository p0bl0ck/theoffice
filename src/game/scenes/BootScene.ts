import Phaser from "phaser";
import { generateTileTextures } from "../utils/TileTextureGenerator";
import { Direction } from "../entities/Character";
import { createLogger } from "../utils/Logger";

const log = createLogger("BootScene");

/**
 * Maps each direction to a spritesheet frame index.
 * The character.png spritesheet has 8 frames for 8 directions.
 */
const DIRECTION_FRAMES: Record<Direction, number> = {
  s: 0,
  se: 1,
  e: 2,
  ne: 3,
  n: 4,
  nw: 5,
  w: 6,
  sw: 7,
};

const DIRECTIONS: Direction[] = ["s", "se", "e", "ne", "n", "nw", "w", "sw"];

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: "BootScene" });
  }

  preload(): void {
    log.info("Loading assets");
    this.load.spritesheet("character", "assets/character.png", {
      frameWidth: 32,
      frameHeight: 48,
    });
  }

  create(): void {
    log.info("create() started");

    generateTileTextures(this);
    log.info("Tile textures generated");

    // Generic walk animation (all 8 frames cycling)
    this.anims.create({
      key: "walk",
      frames: this.anims.generateFrameNumbers("character", { start: 0, end: 7 }),
      frameRate: 10,
      repeat: -1,
    });

    // Per-direction walk animations (single-frame "animations" that hold the correct pose)
    for (const dir of DIRECTIONS) {
      const frame = DIRECTION_FRAMES[dir];
      this.anims.create({
        key: `walk-${dir}`,
        frames: [{ key: "character", frame }],
        frameRate: 10,
        repeat: -1,
      });

      this.anims.create({
        key: `idle-${dir}`,
        frames: [{ key: "character", frame }],
        frameRate: 1,
        repeat: 0,
      });
    }

    log.info("Animations created");

    log.info("Transitioning to OfficeScene");
    this.scene.start("OfficeScene");
  }
}
