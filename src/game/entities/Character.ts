import Phaser from "phaser";
import { CHARACTER_SPEED } from "../constants";

export class Character extends Phaser.GameObjects.Sprite {
  private moveTween: Phaser.Tweens.Tween | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, "character");
    this.setOrigin(0.5, 0.75);
    this.updateDepth();
  }

  moveTo(targetX: number, targetY: number): void {
    // Stop any existing movement
    if (this.moveTween) {
      this.moveTween.stop();
      this.moveTween = null;
    }

    const distance = Phaser.Math.Distance.Between(
      this.x,
      this.y,
      targetX,
      targetY
    );

    if (distance < 2) return;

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
      },
    });
  }

  updateDepth(): void {
    this.setDepth(this.y);
  }
}
