import { GOT_CONFIG } from "../config.mjs";
import { computeIntrigueInfluence } from "./encounter-math.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class IntrigueTrackerV2 extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "got-intrigue-tracker",
    classes: ["got-rpg", "encounter", "intrigue"],
    position: { width: 520, height: 420 },
    window: { title: "GOT.Encounters.IntrigueTitle", resizable: true },
    actions: {
      calculateInfluence: IntrigueTrackerV2.#onCalculateInfluence
    }
  };

  static PARTS = {
    body: { template: "systems/got-rpg/templates/encounters/intrigue-tracker.hbs" }
  };

  #lastResult = null;

  async _prepareContext() {
    return {
      techniques: Object.entries(GOT_CONFIG.INTRIGUE_TECHNIQUES).map(([key, def]) => ({
        key,
        label: game.i18n.localize(def.label)
      })),
      dispositions: Object.entries(GOT_CONFIG.DISPOSITIONS).map(([key, def]) => ({
        key,
        dr: def.dr,
        label: `${game.i18n.localize(def.label)} (RD ${def.dr})`
      })),
      lastResult: this.#lastResult
    };
  }

  static async #onCalculateInfluence(_event, target) {
    const form = target.closest("form");
    const degrees = Number(form.elements.degrees.value ?? 1);
    const abilityRank = Number(form.elements.abilityRank.value ?? 3);
    const dispositionKey = form.elements.disposition.value ?? "indifferent";
    const dr = GOT_CONFIG.DISPOSITIONS[dispositionKey]?.dr ?? 4;

    this.#lastResult = computeIntrigueInfluence({ degrees, abilityRank, dispositionDr: dr });
    this.render();
  }
}
