import Phaser from "phaser";
import { Character } from "./Character";
import { TileCoord } from "../utils/Pathfinder";
import { TILE_WIDTH, TILE_HEIGHT } from "../constants";
import { DialogChoice } from "../ui/DialogBox";
import { getDialog, DialogNode } from "../data/dialogs";
import { createLogger } from "../utils/Logger";

const log = createLogger("NPC");

// Forward-declare OfficeScene to avoid circular imports
type OfficeScene = Phaser.Scene & {
  pathfinder: { findPath(a: TileCoord, b: TileCoord): TileCoord[] | null; isWalkable(x: number, y: number): boolean };
  dialogBox: { show(text: string, choices?: DialogChoice[]): void; isOpen: boolean };
  taskSystem: { advanceStep(taskId: string, stepId: string): void };
  tileToWorldCenter(tx: number, ty: number): { x: number; y: number };
};

const NPC_NAMES: Record<string, string> = {
  dave: "Dave",
  sarah: "Sarah",
  bob: "Bob",
};

export class NPC extends Character {
  readonly id: string;
  readonly displayName: string;
  private dialogId: string;
  private currentDialogNode: string = "start";

  // Wander behavior
  private wanderPoints: TileCoord[] = [];
  private wanderIndex = 0;
  private wanderTimer = 0;
  private wanderDelay = 3000; // ms between wander moves

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    id: string,
    dialogId: string
  ) {
    super(scene, x, y);
    this.id = id;
    this.displayName = NPC_NAMES[id] ?? id;
    this.dialogId = dialogId;

    // Tint the NPC sprite slightly to distinguish from player
    this.setTint(0xaaddff);

    log.info(`NPC "${this.displayName}" created at (${x}, ${y})`);
  }

  setWanderPoints(points: TileCoord[]): void {
    this.wanderPoints = points;
    this.wanderIndex = 0;
  }

  updateBehavior(delta: number): void {
    if (this.wanderPoints.length < 2) return;
    if (this.isMoving) return;

    this.wanderTimer += delta;
    if (this.wanderTimer < this.wanderDelay) return;
    this.wanderTimer = 0;

    // Move to next wander point
    this.wanderIndex = (this.wanderIndex + 1) % this.wanderPoints.length;
    const target = this.wanderPoints[this.wanderIndex];
    const officeScene = this.scene as OfficeScene;

    const path = officeScene.pathfinder.findPath(
      { x: this.tileX, y: this.tileY },
      target
    );
    if (path && path.length > 1) {
      const waypoints = path.slice(1).map((t) => officeScene.tileToWorldCenter(t.x, t.y));
      this.moveAlongPath(waypoints, path.slice(1));
    }
  }

  interact(scene: OfficeScene): void {
    if (scene.dialogBox.isOpen) return;

    const dialog = getDialog(this.dialogId);
    if (!dialog) {
      scene.dialogBox.show(`${this.displayName}: ...`);
      return;
    }

    this.showDialogNode(scene, dialog, this.currentDialogNode);
  }

  private showDialogNode(
    scene: OfficeScene,
    dialog: Record<string, DialogNode>,
    nodeId: string
  ): void {
    const node = dialog[nodeId];
    if (!node) {
      scene.dialogBox.show(`${this.displayName}: ...`);
      return;
    }

    const text = `${this.displayName}: ${node.text}`;

    if (node.choices && node.choices.length > 0) {
      const choices: DialogChoice[] = node.choices.map((c) => ({
        label: c.label,
        callback: () => {
          // Advance task if this choice triggers a step
          if (c.advanceTask) {
            scene.taskSystem.advanceStep(c.advanceTask.taskId, c.advanceTask.stepId);
          }
          if (c.next) {
            this.currentDialogNode = c.next;
            this.showDialogNode(scene, dialog, c.next);
          }
        },
      }));
      scene.dialogBox.show(text, choices);
    } else {
      // Advance task if this node triggers a step
      if (node.advanceTask) {
        scene.taskSystem.advanceStep(node.advanceTask.taskId, node.advanceTask.stepId);
      }
      scene.dialogBox.show(text);
      // If there's a "next" on the node itself, advance state for next interaction
      if (node.next) {
        this.currentDialogNode = node.next;
      }
    }
  }

  /** Reset dialog to start. */
  resetDialog(): void {
    this.currentDialogNode = "start";
  }
}
