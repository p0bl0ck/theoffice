import { TaskDef } from "../systems/TaskSystem";

export const TASK_DEFINITIONS: TaskDef[] = [
  {
    id: "bring-coffee",
    title: "Coffee Run",
    description: "Dave needs a cup of coffee. Find the coffee machine and bring him one.",
    steps: [
      { id: "talk-dave", description: "Talk to Dave" },
      { id: "get-coffee", description: "Get coffee from the machine" },
      { id: "deliver-coffee", description: "Bring the coffee to Dave" },
    ],
  },
  {
    id: "find-stapler",
    title: "The Missing Stapler",
    description: "Sarah has lost her stapler. Search the desks on the east side of the office.",
    steps: [
      { id: "talk-sarah", description: "Talk to Sarah" },
      { id: "find-it", description: "Find the stapler at a desk" },
      { id: "return-stapler", description: "Return the stapler to Sarah" },
    ],
  },
];
