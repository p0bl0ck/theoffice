import { createLogger } from "../utils/Logger";

const log = createLogger("TaskSystem");

export type TaskStatus = "locked" | "active" | "completed";
export type StepStatus = "pending" | "completed";

export interface TaskStepDef {
  id: string;
  description: string;
}

export interface TaskDef {
  id: string;
  title: string;
  description: string;
  steps: TaskStepDef[];
}

export interface TaskStep {
  id: string;
  description: string;
  status: StepStatus;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  steps: TaskStep[];
}

export class TaskSystem {
  private tasks = new Map<string, Task>();
  private listeners: Array<(task: Task) => void> = [];

  registerTask(def: TaskDef): void {
    this.tasks.set(def.id, {
      id: def.id,
      title: def.title,
      description: def.description,
      status: "locked",
      steps: def.steps.map((s) => ({
        id: s.id,
        description: s.description,
        status: "pending" as StepStatus,
      })),
    });
    log.info("Task registered", { id: def.id });
  }

  activateTask(taskId: string): void {
    const task = this.tasks.get(taskId);
    if (!task || task.status !== "locked") return;
    task.status = "active";
    log.info("Task activated", { id: taskId });
    this.notify(task);
  }

  advanceStep(taskId: string, stepId: string): void {
    const task = this.tasks.get(taskId);
    if (!task || task.status !== "active") return;

    const step = task.steps.find((s) => s.id === stepId);
    if (!step || step.status === "completed") return;

    step.status = "completed";
    log.info("Step completed", { taskId, stepId });

    // Check if all steps are done
    if (task.steps.every((s) => s.status === "completed")) {
      task.status = "completed";
      log.info("Task completed!", { taskId });
    }

    this.notify(task);
  }

  getTask(taskId: string): Task | undefined {
    return this.tasks.get(taskId);
  }

  getActiveTasks(): Task[] {
    return Array.from(this.tasks.values()).filter((t) => t.status === "active");
  }

  getCompletedTasks(): Task[] {
    return Array.from(this.tasks.values()).filter((t) => t.status === "completed");
  }

  getAllTasks(): Task[] {
    return Array.from(this.tasks.values());
  }

  onChange(listener: (task: Task) => void): void {
    this.listeners.push(listener);
  }

  private notify(task: Task): void {
    for (const listener of this.listeners) {
      listener(task);
    }
  }
}
