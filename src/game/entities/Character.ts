import Phaser from "phaser";
import { CHARACTER_SPEED } from "../constants";
import { createLogger } from "../utils/Logger";
import { TileCoord } from "../utils/Pathfinder";

const log = createLogger("Character");

export type Direction = "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw";

export class Character extends Phaser.GameObjects.Sprite {
  private moveTween: Phaser.Tweens.Tween | null = null;
  private pathQueue: { x: number; y: number }[] = [];
  private _isMoving = false;
  direction: Direction = "se";

  /** Current tile position (updated when a path starts / each segment completes). */
  tileX = 0;
  tileY = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "character");
    this.setOrigin(0.5, 0.85);
    this.updateDepth();
    log.info("Created at", { x, y });
  }

  get isMoving(): boolean {
    return this._isMoving;
  }

  /**
   * Move along a path of world-coordinate waypoints.
   * Each waypoint is a pixel position (center of a tile).
   */
  moveAlongPath(
    waypoints: { x: number; y: number }[],
    tilePath: TileCoord[],
    onComplete?: () => void
  ): void {
    this.stopMovement();
    if (waypoints.length === 0) return;

    this.pathQueue = waypoints.slice();
    this._isMoving = true;
    this.walkNextSegment(tilePath, 0, onComplete);
  }

  stopMovement(): void {
    if (this.moveTween) {
      this.moveTween.stop();
      this.moveTween = null;
    }
    this.pathQueue = [];
    if (this._isMoving) {
      this._isMoving = false;
      this.stop();
      this.playIdle();
    }
  }

  private walkNextSegment(
    tilePath: TileCoord[],
    segmentIndex: number,
    onComplete?: () => void
  ): void {
    if (this.pathQueue.length === 0) {
      this._isMoving = false;
      this.stop();
      this.playIdle();
      // Update tile pos to final destination
      if (tilePath.length > 0) {
        const last = tilePath[tilePath.length - 1];
        this.tileX = last.x;
        this.tileY = last.y;
      }
      onComplete?.();
      return;
    }

    const target = this.pathQueue.shift()!;
    const distance = Phaser.Math.Distance.Between(this.x, this.y, target.x, target.y);
    if (distance < 2) {
      this.walkNextSegment(tilePath, segmentIndex + 1, onComplete);
      return;
    }

    // Determine direction and play correct animation
    this.direction = this.calcDirection(target.x - this.x, target.y - this.y);
    this.playWalk();

    const duration = (distance / CHARACTER_SPEED) * 1000;

    this.moveTween = this.scene.tweens.add({
      targets: this,
      x: target.x,
      y: target.y,
      duration,
      ease: "Linear",
      onUpdate: () => {
        this.updateDepth();
      },
      onComplete: () => {
        this.moveTween = null;
        // Update tile pos for this segment
        if (segmentIndex < tilePath.length) {
          this.tileX = tilePath[segmentIndex].x;
          this.tileY = tilePath[segmentIndex].y;
        }
        this.walkNextSegment(tilePath, segmentIndex + 1, onComplete);
      },
    });
  }

  /** Legacy single-target move (still useful for simple cases). */
  moveTo(targetX: number, targetY: number): void {
    this.stopMovement();

    const distance = Phaser.Math.Distance.Between(this.x, this.y, targetX, targetY);
    if (distance < 2) return;

    this._isMoving = true;
    this.direction = this.calcDirection(targetX - this.x, targetY - this.y);
    this.playWalk();

    const duration = (distance / CHARACTER_SPEED) * 1000;

    this.moveTween = this.scene.tweens.add({
      targets: this,
      x: targetX,
      y: targetY,
      duration,
      ease: "Sine.easeInOut",
      onUpdate: () => {
        this.updateDepth();
      },
      onComplete: () => {
        this.moveTween = null;
        this._isMoving = false;
        this.stop();
        this.playIdle();
      },
    });
  }

  calcDirection(dx: number, dy: number): Direction {
    // In isometric space:
    // moving +x in tile grid → screen dx>0, dy>0  (SE)
    // moving -x in tile grid → screen dx<0, dy<0  (NW)
    // moving +y in tile grid → screen dx<0, dy>0  (SW)
    // moving -y in tile grid → screen dx>0, dy<0  (NE)
    const angle = Math.atan2(dy, dx) * (180 / Math.PI);
    if (angle >= -22.5 && angle < 22.5) return "e";
    if (angle >= 22.5 && angle < 67.5) return "se";
    if (angle >= 67.5 && angle < 112.5) return "s";
    if (angle >= 112.5 && angle < 157.5) return "sw";
    if (angle >= 157.5 || angle < -157.5) return "w";
    if (angle >= -157.5 && angle < -112.5) return "nw";
    if (angle >= -112.5 && angle < -67.5) return "n";
    return "ne";
  }

  playWalk(): void {
    const animKey = `walk-${this.direction}`;
    if (this.scene.anims.exists(animKey)) {
      this.play(animKey, true);
    } else {
      // Fallback to generic walk
      this.play("walk", true);
    }
  }

  playIdle(): void {
    const animKey = `idle-${this.direction}`;
    if (this.scene.anims.exists(animKey)) {
      this.play(animKey, true);
    } else {
      this.stop();
      // Set frame based on direction for idle pose
      this.setFrame(this.getDirectionFrame());
    }
  }

  private getDirectionFrame(): number {
    // Map 8 directions to the 8 spritesheet frames
    const map: Record<Direction, number> = {
      s: 0,
      se: 1,
      e: 2,
      ne: 3,
      n: 4,
      nw: 5,
      w: 6,
      sw: 7,
    };
    return map[this.direction];
  }

  updateDepth(): void {
    this.setDepth(this.y);
  }
}
