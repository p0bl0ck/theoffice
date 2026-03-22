import Phaser from "phaser";
import {
  TILE_WIDTH,
  TILE_HEIGHT,
  MAP_WIDTH,
  MAP_HEIGHT,
  TILE,
  WALKABLE_TILES,
  CAMERA_MIN_ZOOM,
  CAMERA_MAX_ZOOM,
  CAMERA_ZOOM_STEP,
} from "../constants";
import { Character } from "../entities/Character";

export class OfficeScene extends Phaser.Scene {
  private map: Phaser.Tilemaps.Tilemap;
  private layer: Phaser.Tilemaps.TilemapLayer;
  private character: Character;
  private dragStart: Phaser.Math.Vector2 | null = null;
  private cameraStart: Phaser.Math.Vector2 | null = null;

  constructor() {
    super({ key: "OfficeScene" });
  }

  create(): void {
    this.createTilemap();
    this.createCharacter();
    this.setupCamera();
    this.setupInput();
  }

  private createTilemap(): void {
    // Build tile data procedurally
    const mapData = new Phaser.Tilemaps.MapData({
      width: MAP_WIDTH,
      height: MAP_HEIGHT,
      tileWidth: TILE_WIDTH,
      tileHeight: TILE_HEIGHT,
      orientation: Phaser.Tilemaps.Orientation.ISOMETRIC,
    });

    this.map = new Phaser.Tilemaps.Tilemap(this, mapData);

    const tileset = this.map.addTilesetImage(
      "office-tiles",
      "tiles",
      TILE_WIDTH,
      TILE_HEIGHT + 12, // account for block height in the strip
      0,
      0
    )!;

    this.layer = this.map.createBlankLayer("ground", tileset)!;

    // Fill the map
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const tileIndex = this.getTileType(x, y);
        this.layer.putTileAt(tileIndex, x, y);
      }
    }

    // Center the layer in the world
    this.layer.setPosition(640, 100);
  }

  private getTileType(x: number, y: number): number {
    // Walls on edges
    if (x === 0 || y === 0 || x === MAP_WIDTH - 1 || y === MAP_HEIGHT - 1) {
      return TILE.WALL;
    }

    // Desks in a grid pattern (every 4 tiles, offset from walls)
    if (
      x >= 3 &&
      x <= MAP_WIDTH - 4 &&
      y >= 3 &&
      y <= MAP_HEIGHT - 4 &&
      x % 4 === 3 &&
      y % 4 === 3
    ) {
      return TILE.DESK;
    }

    // Checkerboard floor
    return (x + y) % 2 === 0 ? TILE.FLOOR : TILE.FLOOR_ALT;
  }

  private createCharacter(): void {
    // Place character at tile (2, 2)
    const startTile = this.layer.tileToWorldXY(2, 2)!;
    this.character = new Character(
      this,
      startTile.x + TILE_WIDTH / 2,
      startTile.y + TILE_HEIGHT / 2
    );
    this.add.existing(this.character);
  }

  private setupCamera(): void {
    const cam = this.cameras.main;

    // Center camera on the map
    cam.centerOn(
      this.layer.x + (MAP_WIDTH * TILE_WIDTH) / 2,
      this.layer.y + (MAP_HEIGHT * TILE_HEIGHT) / 2
    );

    // Scroll wheel zoom
    this.input.on("wheel", (_pointer: Phaser.Input.Pointer, _gos: unknown[], _dx: number, dy: number) => {
      const newZoom = Phaser.Math.Clamp(
        cam.zoom + (dy > 0 ? -CAMERA_ZOOM_STEP : CAMERA_ZOOM_STEP),
        CAMERA_MIN_ZOOM,
        CAMERA_MAX_ZOOM
      );
      cam.setZoom(newZoom);
    });
  }

  private setupInput(): void {
    // Right-click drag to pan
    this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (pointer.rightButtonDown()) {
        this.dragStart = new Phaser.Math.Vector2(pointer.x, pointer.y);
        this.cameraStart = new Phaser.Math.Vector2(
          this.cameras.main.scrollX,
          this.cameras.main.scrollY
        );
      }
    });

    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      if (pointer.rightButtonDown() && this.dragStart && this.cameraStart) {
        const cam = this.cameras.main;
        const dx = (this.dragStart.x - pointer.x) / cam.zoom;
        const dy = (this.dragStart.y - pointer.y) / cam.zoom;
        cam.scrollX = this.cameraStart.x + dx;
        cam.scrollY = this.cameraStart.y + dy;
      }
    });

    this.input.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      if (!pointer.rightButtonDown()) {
        this.dragStart = null;
        this.cameraStart = null;
      }
    });

    // Disable right-click context menu
    this.game.canvas.addEventListener("contextmenu", (e) => {
      e.preventDefault();
    });

    // Left-click to move character
    this.input.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      if (pointer.leftButtonReleased()) {
        this.handleClickToMove(pointer);
      }
    });
  }

  private handleClickToMove(pointer: Phaser.Input.Pointer): void {
    const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);

    const tileXY = this.layer.worldToTileXY(worldPoint.x, worldPoint.y, true);
    if (!tileXY) return;

    const tx = Math.floor(tileXY.x);
    const ty = Math.floor(tileXY.y);

    // Bounds check
    if (tx < 0 || tx >= MAP_WIDTH || ty < 0 || ty >= MAP_HEIGHT) return;

    const tile = this.layer.getTileAt(tx, ty);
    if (!tile) return;

    // Only move to walkable tiles
    if (!WALKABLE_TILES.has(tile.index)) return;

    // Get world position of the target tile center
    const targetWorld = this.layer.tileToWorldXY(tx, ty)!;
    this.character.moveTo(
      targetWorld.x + TILE_WIDTH / 2,
      targetWorld.y + TILE_HEIGHT / 2
    );
  }

  update(): void {
    this.character.updateDepth();
  }
}
