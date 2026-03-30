export interface DialogChoice {
  label: string;
  next?: string;
  advanceTask?: { taskId: string; stepId: string };
}

export interface DialogNode {
  text: string;
  choices?: DialogChoice[];
  next?: string; // auto-advance to this node on next interaction
  advanceTask?: { taskId: string; stepId: string };
}

export type DialogTree = Record<string, DialogNode>;

const DIALOG_TREES: Record<string, DialogTree> = {
  dave_dialog: {
    start: {
      text: "Hey there! I'm Dave. I could really use a cup of coffee...",
      choices: [
        {
          label: "I'll get you one!",
          next: "waiting",
          advanceTask: { taskId: "bring-coffee", stepId: "talk-dave" },
        },
        { label: "Maybe later.", next: "start" },
      ],
    },
    waiting: {
      text: "Still waiting on that coffee... The machine is by the west wall.",
      choices: [
        { label: "I'm on it!", next: "waiting" },
      ],
    },
    delivered: {
      text: "Thanks for the coffee! You're a lifesaver. Sarah was looking for help with something, by the way.",
      next: "done",
      advanceTask: { taskId: "bring-coffee", stepId: "deliver-coffee" },
    },
    done: {
      text: "This coffee is great. You should go talk to Sarah!",
    },
  },

  sarah_dialog: {
    start: {
      text: "Hi! I'm Sarah from accounting. Have you seen my stapler? I think someone on the east side of the office borrowed it.",
      choices: [
        {
          label: "I'll look for it.",
          next: "searching",
          advanceTask: { taskId: "find-stapler", stepId: "talk-sarah" },
        },
        { label: "Not right now.", next: "start" },
      ],
    },
    searching: {
      text: "Any luck finding my stapler? Try checking the desks on the east side.",
    },
    found: {
      text: "You found it! Thank you so much! You're really settling in well here.",
      advanceTask: { taskId: "find-stapler", stepId: "return-stapler" },
      next: "done",
    },
    done: {
      text: "Thanks again for finding my stapler!",
    },
  },

  bob_dialog: {
    start: {
      text: "Hey! I'm Bob. I like to walk around the office. Keeps the creative juices flowing, you know?",
      choices: [
        { label: "Makes sense.", next: "chat" },
        { label: "Don't you have work to do?", next: "defense" },
      ],
    },
    chat: {
      text: "This office has its quirks. Dave is always asking for coffee, and Sarah keeps losing her stapler. Welcome to the team!",
    },
    defense: {
      text: "Walking IS my work! I'm the... uh... office wellness coordinator. Yeah, that's it.",
    },
  },
};

/**
 * Map NPC ids to their dialog tree keys.
 * This allows referencing by a simple string id.
 */
export const DIALOGS: Record<string, string> = {
  dave: "dave_dialog",
  sarah: "sarah_dialog",
  bob: "bob_dialog",
};

export function getDialog(dialogId: string): DialogTree | null {
  return DIALOG_TREES[dialogId] ?? null;
}
