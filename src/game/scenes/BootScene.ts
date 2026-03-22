import Phaser from "phaser";
import {
  generateTileTextures,
  generateCharacterTexture,
} from "../utils/TileTextureGenerator";

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: "BootScene" });
  }

  create(): void {
    generateTileTextures(this);
    generateCharacterTexture(this);
    this.scene.start("OfficeScene");
  }
}
