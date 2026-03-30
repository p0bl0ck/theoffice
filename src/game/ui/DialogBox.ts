import Phaser from "phaser";
import { createLogger } from "../utils/Logger";

const log = createLogger("DialogBox");

export interface DialogChoice {
  label: string;
  callback: () => void;
}

const BOX_WIDTH = 500;
const BOX_HEIGHT = 120;
const PADDING = 16;
const CHOICE_HEIGHT = 28;
const BG_COLOR = 0x1a1a2e;
const BORDER_COLOR = 0x8b9dc3;

/** Minimum ms after show() before a plain dialog can be dismissed. */
const DISMISS_DELAY = 200;

export class DialogBox {
  private scene: Phaser.Scene;
  private container: Phaser.GameObjects.Container;
  private bg: Phaser.GameObjects.Graphics;
  private textObj: Phaser.GameObjects.Text;
  private choiceTexts: Phaser.GameObjects.Text[] = [];
  private _isOpen = false;
  private _hasChoices = false;
  private showTime = 0;

  get isOpen(): boolean {
    return this._isOpen;
  }

  get hasChoices(): boolean {
    return this._hasChoices;
  }

  constructor(scene: Phaser.Scene) {
    this.scene = scene;

    this.container = scene.add.container(0, 0);
    this.container.setDepth(10000);
    this.container.setVisible(false);

    this.bg = scene.add.graphics();
    this.container.add(this.bg);

    this.textObj = scene.add.text(PADDING, PADDING, "", {
      fontFamily: "monospace",
      fontSize: "14px",
      color: "#ffffff",
      wordWrap: { width: BOX_WIDTH - PADDING * 2 },
    });
    this.container.add(this.textObj);
  }

  /** Call every frame from the scene's update() to keep the box positioned correctly. */
  updatePosition(): void {
    if (!this._isOpen) return;
    this.repositionToCamera();
  }

  private repositionToCamera(): void {
    const cam = this.scene.cameras.main;
    const { width, height } = this.scene.scale;
    const totalChoiceHeight = this.choiceTexts.length > 0
      ? this.choiceTexts.length * CHOICE_HEIGHT + PADDING
      : 0;
    const boxH = BOX_HEIGHT + totalChoiceHeight;

    this.container.setPosition(
      cam.scrollX + (width - BOX_WIDTH) / 2,
      cam.scrollY + height - boxH - 20
    );
  }

  show(text: string, choices?: DialogChoice[]): void {
    this.clearChoices();
    this._hasChoices = !!(choices && choices.length > 0);
    this.showTime = this.scene.time.now;

    const totalChoiceHeight = this._hasChoices ? choices!.length * CHOICE_HEIGHT + PADDING : 0;
    const boxH = BOX_HEIGHT + totalChoiceHeight;

    this.bg.clear();
    this.bg.fillStyle(BG_COLOR, 0.92);
    this.bg.fillRoundedRect(0, 0, BOX_WIDTH, boxH, 8);
    this.bg.lineStyle(2, BORDER_COLOR, 1);
    this.bg.strokeRoundedRect(0, 0, BOX_WIDTH, boxH, 8);

    this.textObj.setText(text);

    if (this._hasChoices) {
      const startY = BOX_HEIGHT - PADDING / 2;
      choices!.forEach((choice, i) => {
        const choiceText = this.scene.add.text(
          PADDING + 8,
          startY + i * CHOICE_HEIGHT,
          `> ${choice.label}`,
          {
            fontFamily: "monospace",
            fontSize: "13px",
            color: "#8b9dc3",
          }
        );
        choiceText.setInteractive({ useHandCursor: true });
        choiceText.on("pointerover", () => choiceText.setColor("#ffffff"));
        choiceText.on("pointerout", () => choiceText.setColor("#8b9dc3"));
        choiceText.on("pointerup", () => {
          this.hide();
          choice.callback();
        });
        this.container.add(choiceText);
        this.choiceTexts.push(choiceText);
      });
    }

    this.container.setVisible(true);
    this._isOpen = true;
    this.repositionToCamera();
    log.info("Shown", { text: text.substring(0, 40), hasChoices: this._hasChoices });
  }

  /**
   * Try to dismiss a plain (no-choices) dialog.
   * Returns true if the dialog was dismissed, false if it can't be dismissed yet.
   * Called by the scene's click handler.
   */
  tryDismiss(): boolean {
    if (!this._isOpen) return false;
    if (this._hasChoices) return false;
    if (this.scene.time.now - this.showTime < DISMISS_DELAY) return false;
    this.hide();
    return true;
  }

  hide(): void {
    this.container.setVisible(false);
    this._isOpen = false;
    this._hasChoices = false;
    this.clearChoices();
    log.info("Hidden");
  }

  private clearChoices(): void {
    for (const ct of this.choiceTexts) {
      ct.destroy();
    }
    this.choiceTexts = [];
  }
}
