import { GOT_CONFIG } from "../config.mjs";
import { resolveWarfareDamage } from "./encounter-math.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class WarfareTrackerV2 extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "got-warfare-tracker",
    classes: ["got-rpg", "encounter", "warfare"],
    position: { width: 520, height: 420 },
    window: { title: "GOT.Encounters.WarfareTitle", resizable: true },
    actions: {
      resolveAttack: WarfareTrackerV2.#onResolveAttack
    }
  };

  static PARTS = {
    body: { template: "systems/got-rpg/templates/encounters/warfare-tracker.hbs" }
  };

  #lastResult = null;

  async _prepareContext() {
    return {
      orders: Object.entries(GOT_CONFIG.WARFARE_ORDERS).map(([key, def]) => ({
        key,
        label: game.i18n.localize(def.label)
      })),
      lastResult: this.#lastResult
    };
  }

  static async #onResolveAttack(_event, target) {
    const form = target.closest("form");
    this.#lastResult = resolveWarfareDamage({
      attackDegrees: Number(form.elements.attackDegrees.value ?? 1),
      baseDamage: Number(form.elements.baseDamage.value ?? 2),
      targetArmorRating: Number(form.elements.targetArmorRating.value ?? 0),
      currentHealth: Number(form.elements.currentHealth.value ?? 6)
    });
    this.render();
  }
}
