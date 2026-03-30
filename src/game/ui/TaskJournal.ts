import Phaser from "phaser";
import { TaskSystem, Task } from "../systems/TaskSystem";
import { createLogger } from "../utils/Logger";

const log = createLogger("TaskJournal");

const JOURNAL_WIDTH = 260;
const PADDING = 12;
const LINE_HEIGHT = 18;
const HEADER_HEIGHT = 32;

export class TaskJournal {
  private scene: Phaser.Scene;
  private taskSystem: TaskSystem;
  private container: Phaser.GameObjects.Container;
  private bg: Phaser.GameObjects.Graphics;
  private contentTexts: Phaser.GameObjects.Text[] = [];
  private toggleBtn: Phaser.GameObjects.Text;
  private expanded = false;

  constructor(scene: Phaser.Scene, taskSystem: TaskSystem) {
    this.scene = scene;
    this.taskSystem = taskSystem;

    // Toggle button (always visible in top-right)
    this.toggleBtn = scene.add.text(0, 0, "[Tasks]", {
      fontFamily: "monospace",
      fontSize: "14px",
      color: "#8b9dc3",
      backgroundColor: "#1a1a2e",
      padding: { x: 8, y: 4 },
    });
    this.toggleBtn.setDepth(10001);
    this.toggleBtn.setInteractive({ useHandCursor: true });
    this.toggleBtn.on("pointerup", () => this.toggle());
    this.toggleBtn.on("pointerover", () => this.toggleBtn.setColor("#ffffff"));
    this.toggleBtn.on("pointerout", () => this.toggleBtn.setColor("#8b9dc3"));

    // Container for the expanded journal
    this.container = scene.add.container(0, 0);
    this.container.setDepth(10000);
    this.container.setVisible(false);

    this.bg = scene.add.graphics();
    this.container.add(this.bg);

    // Listen for task updates
    taskSystem.onChange(() => this.refresh());
  }

  /** Call every frame from the scene's update() to keep UI positioned correctly. */
  updatePosition(): void {
    const cam = this.scene.cameras.main;
    const { width } = this.scene.scale;
    this.toggleBtn.setPosition(cam.scrollX + width - 80, cam.scrollY + 10);
    this.container.setPosition(
      cam.scrollX + width - JOURNAL_WIDTH - 10,
      cam.scrollY + 40
    );
  }

  private toggle(): void {
    this.expanded = !this.expanded;
    this.container.setVisible(this.expanded);
    if (this.expanded) {
      this.refresh();
    }
    this.toggleBtn.setText(this.expanded ? "[Close]" : "[Tasks]");
  }

  private refresh(): void {
    // Clear old content
    for (const t of this.contentTexts) t.destroy();
    this.contentTexts = [];

    const active = this.taskSystem.getActiveTasks();
    const completed = this.taskSystem.getCompletedTasks();

    let y = PADDING;
    const addLine = (text: string, color: string, size = "13px") => {
      const t = this.scene.add.text(PADDING, y, text, {
        fontFamily: "monospace",
        fontSize: size,
        color,
        wordWrap: { width: JOURNAL_WIDTH - PADDING * 2 },
      });
      this.container.add(t);
      this.contentTexts.push(t);
      y += t.height + 4;
    };

    addLine("ACTIVE TASKS", "#ffffff", "14px");
    y += 4;

    if (active.length === 0) {
      addLine("  No active tasks.", "#666666");
    } else {
      for (const task of active) {
        addLine(task.title, "#ffdd57");
        for (const step of task.steps) {
          const icon = step.status === "completed" ? "[x]" : "[ ]";
          const col = step.status === "completed" ? "#4ade80" : "#aaaaaa";
          addLine(`  ${icon} ${step.description}`, col);
        }
        y += 4;
      }
    }

    if (completed.length > 0) {
      y += 8;
      addLine("COMPLETED", "#888888", "14px");
      y += 4;
      for (const task of completed) {
        addLine(`  ✓ ${task.title}`, "#4ade80");
      }
    }

    // Draw background
    const totalHeight = y + PADDING;
    this.bg.clear();
    this.bg.fillStyle(0x1a1a2e, 0.92);
    this.bg.fillRoundedRect(0, 0, JOURNAL_WIDTH, totalHeight, 8);
    this.bg.lineStyle(1, 0x8b9dc3, 0.5);
    this.bg.strokeRoundedRect(0, 0, JOURNAL_WIDTH, totalHeight, 8);
  }
}
