import Phaser from "phaser";
import {
  TILE_WIDTH,
  TILE_HEIGHT,
  MAP_WIDTH,
  MAP_HEIGHT,
  TILE,
  WALKABLE_TILES,
} from "../constants";
import { Character } from "../entities/Character";
import { Pathfinder, TileCoord } from "../utils/Pathfinder";
import { InteractionSystem, Interactable } from "../systems/InteractionSystem";
import { DialogBox } from "../ui/DialogBox";
import { NPC } from "../entities/NPC";
import { TaskSystem } from "../systems/TaskSystem";
import { TaskJournal } from "../ui/TaskJournal";
import { DIALOGS } from "../data/dialogs";
import { TASK_DEFINITIONS } from "../data/tasks";
import { createLogger } from "../utils/Logger";

const log = createLogger("OfficeScene");

export class OfficeScene extends Phaser.Scene {
  private map: Phaser.Tilemaps.Tilemap;
  private layer: Phaser.Tilemaps.TilemapLayer;
  character: Character;
  pathfinder: Pathfinder;
  interactionSystem: InteractionSystem;
  dialogBox: DialogBox;
  taskSystem: TaskSystem;
  taskJournal: TaskJournal;
  private npcs: NPC[] = [];
  private hoverHighlight: Phaser.GameObjects.Graphics;

  constructor() {
    super({ key: "OfficeScene" });
  }

  create(): void {
    log.info("create() started");
    this.createTilemap();
    this.pathfinder = new Pathfinder();
    this.pathfinder.buildFromLayer(this.layer);
    this.createCharacter();
    this.setupCamera();

    // UI (on top of everything, fixed to camera)
    this.dialogBox = new DialogBox(this);
    this.taskSystem = new TaskSystem();
    this.taskJournal = new TaskJournal(this, this.taskSystem);
    this.interactionSystem = new InteractionSystem(this);

    this.setupInteractables();
    this.createNPCs();
    this.registerTasks();
    this.setupInput();

    // Hover highlight graphic
    this.hoverHighlight = this.add.graphics();
    this.hoverHighlight.setDepth(0.5);
  }

  private createTilemap(): void {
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
      TILE_HEIGHT + 12,
      0,
      0
    )!;

    this.layer = this.map.createBlankLayer("ground", tileset)!;

    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const tileIndex = this.getTileType(x, y);
        this.layer.putTileAt(tileIndex, x, y);
      }
    }

    this.layer.setPosition(0, 0);
    log.info("Tilemap created", { width: MAP_WIDTH, height: MAP_HEIGHT });
  }

  getTileType(x: number, y: number): number {
    if (x === 0 || y === 0 || x === MAP_WIDTH - 1 || y === MAP_HEIGHT - 1) {
      return TILE.WALL;
    }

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

    return (x + y) % 2 === 0 ? TILE.FLOOR : TILE.FLOOR_ALT;
  }

  private createCharacter(): void {
    const startTile = this.layer.tileToWorldXY(2, 2)!;
    const spawnX = startTile.x + TILE_WIDTH / 2;
    const spawnY = startTile.y + TILE_HEIGHT / 2;
    this.character = new Character(this, spawnX, spawnY);
    this.character.tileX = 2;
    this.character.tileY = 2;
    this.add.existing(this.character);
    log.info("Character spawned at tile (2, 2)", { x: spawnX, y: spawnY });
  }

  private setupCamera(): void {
    const cam = this.cameras.main;

    // Compute map world bounds
    const topLeft = this.layer.tileToWorldXY(0, 0)!;
    const topRight = this.layer.tileToWorldXY(MAP_WIDTH, 0)!;
    const bottomLeft = this.layer.tileToWorldXY(0, MAP_HEIGHT)!;
    const bottomRight = this.layer.tileToWorldXY(MAP_WIDTH, MAP_HEIGHT)!;

    const minX = Math.min(topLeft.x, bottomLeft.x);
    const maxX = Math.max(topRight.x, bottomRight.x);
    const minY = Math.min(topLeft.y, topRight.y);
    const maxY = Math.max(bottomLeft.y, bottomRight.y);

    const padding = 64;
    cam.setBounds(
      minX - padding,
      minY - padding,
      maxX - minX + padding * 2,
      maxY - minY + padding * 2
    );

    // Smooth follow the character
    cam.startFollow(this.character, true, 0.08, 0.08);
    log.info("Camera following character with lerp");
  }

  private setupInteractables(): void {
    // Register desk tiles as interactable
    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        if (this.getTileType(x, y) === TILE.DESK) {
          this.interactionSystem.register({
            tileX: x,
            tileY: y,
            type: "desk",
            label: "Desk",
            onInteract: () => {
              const messages = [
                "A tidy desk. Someone keeps it organized.",
                "Papers are scattered everywhere.",
                "There's a cold cup of coffee here.",
                "You notice a sticky note: 'Remember meeting at 3!'",
                "This desk has a small cactus on it.",
              ];
              const msg = messages[Math.floor(Math.random() * messages.length)];
              this.dialogBox.show(msg);
            },
          });
        }
      }
    }

    // Add a coffee machine at a specific location
    // We'll place it conceptually — pick a walkable spot near wall
    const coffeeTile: TileCoord = { x: 1, y: 5 };
    // Since (1,5) is a wall tile, we'll register it as interactable anyway
    // The player will walk to an adjacent tile
    this.interactionSystem.register({
      tileX: coffeeTile.x,
      tileY: coffeeTile.y,
      type: "coffee-machine",
      label: "Coffee Machine",
      onInteract: () => {
        this.dialogBox.show("You grab a hot cup of coffee. ☕");
        this.taskSystem.advanceStep("bring-coffee", "get-coffee");
      },
    });
  }

  private createNPCs(): void {
    // NPC: Dave at tile (5, 5)
    this.createNPC("dave", 5, 5, DIALOGS["dave"]);

    // NPC: Sarah at tile (10, 8)
    this.createNPC("sarah", 10, 8, DIALOGS["sarah"]);

    // NPC: Bob the wanderer at tile (14, 4)
    const bob = this.createNPC("bob", 14, 4, DIALOGS["bob"]);
    bob.setWanderPoints([
      { x: 14, y: 4 },
      { x: 14, y: 8 },
      { x: 10, y: 4 },
    ]);
  }

  private createNPC(
    id: string,
    tileX: number,
    tileY: number,
    dialogId: string
  ): NPC {
    const worldPos = this.layer.tileToWorldXY(tileX, tileY)!;
    const npc = new NPC(
      this,
      worldPos.x + TILE_WIDTH / 2,
      worldPos.y + TILE_HEIGHT / 2,
      id,
      dialogId
    );
    npc.tileX = tileX;
    npc.tileY = tileY;
    this.add.existing(npc);
    this.npcs.push(npc);

    // Register NPC as interactable
    this.interactionSystem.register({
      tileX,
      tileY,
      type: "npc",
      label: npc.displayName,
      onInteract: () => {
        npc.interact(this);
      },
    });

    return npc;
  }

  private registerTasks(): void {
    for (const def of TASK_DEFINITIONS) {
      this.taskSystem.registerTask(def);
    }
    // Activate the first task
    this.taskSystem.activateTask("bring-coffee");
  }

  private setupInput(): void {
    this.input.on("pointerup", (pointer: Phaser.Input.Pointer) => {
      if (pointer.leftButtonReleased()) {
        this.handleClick(pointer);
      }
    });

    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      this.handleHover(pointer);
    });
  }

  private handleClick(pointer: Phaser.Input.Pointer): void {
    // If a plain dialog is showing, try to dismiss it on click
    if (this.dialogBox.isOpen) {
      this.dialogBox.tryDismiss();
      return;
    }

    const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const tile = this.layer.getIsoTileAtWorldXY(worldPoint.x, worldPoint.y);
    if (!tile || tile.index === -1) return;

    const tileCoord: TileCoord = { x: tile.x, y: tile.y };

    // Check for interactable at this tile
    const interactable = this.interactionSystem.getAt(tile.x, tile.y);
    if (interactable) {
      this.moveToAndInteract(tileCoord, interactable);
      return;
    }

    // Normal movement to walkable tile
    if (!WALKABLE_TILES.has(tile.index)) return;

    this.moveCharacterTo(tileCoord);
  }

  private moveToAndInteract(target: TileCoord, interactable: Interactable): void {
    const from: TileCoord = { x: this.character.tileX, y: this.character.tileY };

    // If already adjacent, just interact
    if (Math.abs(from.x - target.x) + Math.abs(from.y - target.y) <= 1) {
      interactable.onInteract();
      return;
    }

    // Find a walkable neighbor of the target
    const neighbor = this.pathfinder.findNearestWalkableNeighbor(target, from);
    if (!neighbor) {
      log.warn("No walkable neighbor for interactable", target);
      return;
    }

    this.moveCharacterTo(neighbor, () => {
      // Face toward the interactable
      const targetWorld = this.layer.tileToWorldXY(target.x, target.y)!;
      const dx = targetWorld.x + TILE_WIDTH / 2 - this.character.x;
      const dy = targetWorld.y + TILE_HEIGHT / 2 - this.character.y;
      this.character.direction = this.character.calcDirection(dx, dy);
      this.character.playIdle();

      interactable.onInteract();
    });
  }

  moveCharacterTo(target: TileCoord, onComplete?: () => void): void {
    const from: TileCoord = { x: this.character.tileX, y: this.character.tileY };
    const path = this.pathfinder.findPath(from, target);
    if (!path || path.length < 2) {
      onComplete?.();
      return;
    }

    // Convert tile path to world waypoints (skip the first tile — that's where we are)
    const waypoints = path.slice(1).map((t) => {
      const wp = this.layer.tileToWorldXY(t.x, t.y)!;
      return { x: wp.x + TILE_WIDTH / 2, y: wp.y + TILE_HEIGHT / 2 };
    });

    this.character.moveAlongPath(waypoints, path.slice(1), onComplete);
  }

  private handleHover(pointer: Phaser.Input.Pointer): void {
    this.hoverHighlight.clear();

    if (this.dialogBox.isOpen) return;

    const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const tile = this.layer.getIsoTileAtWorldXY(worldPoint.x, worldPoint.y);
    if (!tile || tile.index === -1) return;

    const interactable = this.interactionSystem.getAt(tile.x, tile.y);
    if (interactable) {
      this.drawTileHighlight(tile.x, tile.y, 0xffff00, 0.3);
    }
  }

  private drawTileHighlight(
    tx: number,
    ty: number,
    color: number,
    alpha: number
  ): void {
    const worldPos = this.layer.tileToWorldXY(tx, ty)!;
    const cx = worldPos.x + TILE_WIDTH / 2;
    const cy = worldPos.y + TILE_HEIGHT / 2;
    const hw = TILE_WIDTH / 2;
    const hh = TILE_HEIGHT / 2;

    this.hoverHighlight.fillStyle(color, alpha);
    this.hoverHighlight.beginPath();
    this.hoverHighlight.moveTo(cx, cy - hh);
    this.hoverHighlight.lineTo(cx + hw, cy);
    this.hoverHighlight.lineTo(cx, cy + hh);
    this.hoverHighlight.lineTo(cx - hw, cy);
    this.hoverHighlight.closePath();
    this.hoverHighlight.fillPath();
  }

  /** Convert world position to tile coordinate. */
  worldToTile(worldX: number, worldY: number): TileCoord | null {
    const tile = this.layer.getIsoTileAtWorldXY(worldX, worldY);
    if (!tile || tile.index === -1) return null;
    return { x: tile.x, y: tile.y };
  }

  /** Convert tile coordinate to world center position. */
  tileToWorldCenter(tx: number, ty: number): { x: number; y: number } {
    const wp = this.layer.tileToWorldXY(tx, ty)!;
    return { x: wp.x + TILE_WIDTH / 2, y: wp.y + TILE_HEIGHT / 2 };
  }

  getNPCs(): NPC[] {
    return this.npcs;
  }

  update(_time: number, delta: number): void {
    this.character.updateDepth();
    for (const npc of this.npcs) {
      npc.updateBehavior(delta);
      npc.updateDepth();
    }
    // Keep UI elements positioned correctly relative to camera
    this.dialogBox.updatePosition();
    this.taskJournal.updatePosition();
  }
}
