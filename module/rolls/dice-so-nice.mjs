export const DICE_SO_NICE_SYSTEM_ID = "got-royal-marble";

export const ROYAL_MARBLE_D6_LABELS = [
  "systems/got-rpg/assets/themes/royal-marble/dice/d6-1.png",
  "systems/got-rpg/assets/themes/royal-marble/dice/d6-2.png",
  "systems/got-rpg/assets/themes/royal-marble/dice/d6-3.png",
  "systems/got-rpg/assets/themes/royal-marble/dice/d6-4.png",
  "systems/got-rpg/assets/themes/royal-marble/dice/d6-5.png",
  "systems/got-rpg/assets/themes/royal-marble/dice/d6-6.png"
];

/**
 * Registers the Guerra dos Tronos RPG Royal Marble & Gold 3D dice set in Dice So Nice!.
 * @param {any} dice3d
 */
export function registerDiceSoNice(dice3d) {
  if (!dice3d) return;

  dice3d.addSystem(
    {
      id: DICE_SO_NICE_SYSTEM_ID,
      name: "Guerra dos Tronos — Mármore & Ouro Real"
    },
    "preferred"
  );

  if (typeof dice3d.addTexture === "function") {
    dice3d.addTexture(DICE_SO_NICE_SYSTEM_ID, {
      name: "Mármore & Ouro Real",
      composite: "multiply",
      source: "systems/got-rpg/assets/themes/royal-marble/marble-bg.jpg"
    });
  }

  if (typeof dice3d.addColorset === "function") {
    dice3d.addColorset(
      {
        name: DICE_SO_NICE_SYSTEM_ID,
        description: "Mármore & Ouro Real",
        category: "Guerra dos Tronos RPG",
        foreground: "#b88a32",
        background: "#f7f5f0",
        outline: "#6e4f1c",
        edge: "#c5a059",
        texture: DICE_SO_NICE_SYSTEM_ID,
        material: "stone",
        font: "Cinzel"
      },
      "default"
    );
  }

  dice3d.addDicePreset({
    type: "d6",
    labels: ROYAL_MARBLE_D6_LABELS,
    system: DICE_SO_NICE_SYSTEM_ID
  });
}

/**
 * Attaches the Foundry hook for Dice So Nice! when the module is active.
 */
export function registerDiceSoNiceHook() {
  if (typeof Hooks === "undefined") return;
  Hooks.once("diceSoNiceReady", (dice3d) => registerDiceSoNice(dice3d));
}
