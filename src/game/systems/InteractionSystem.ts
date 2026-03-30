import { createLogger } from "../utils/Logger";

const log = createLogger("InteractionSystem");

export interface Interactable {
  tileX: number;
  tileY: number;
  type: string;
  label: string;
  onInteract: () => void;
}

export class InteractionSystem {
  private interactables = new Map<string, Interactable>();
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  private key(x: number, y: number): string {
    return `${x},${y}`;
  }

  register(interactable: Interactable): void {
    this.interactables.set(
      this.key(interactable.tileX, interactable.tileY),
      interactable
    );
    log.info("Registered", {
      type: interactable.type,
      tile: `(${interactable.tileX},${interactable.tileY})`,
    });
  }

  unregister(x: number, y: number): void {
    this.interactables.delete(this.key(x, y));
  }

  getAt(x: number, y: number): Interactable | null {
    return this.interactables.get(this.key(x, y)) ?? null;
  }

  getAll(): Interactable[] {
    return Array.from(this.interactables.values());
  }
}
