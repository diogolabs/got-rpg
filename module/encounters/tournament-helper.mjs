import { resolveJoustPass } from "./encounter-math.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class TournamentHelperV2 extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "got-tournament-helper",
    classes: ["got-rpg", "encounter", "tournament"],
    position: { width: 460, height: 360 },
    window: { title: "GOT.Encounters.TournamentTitle", resizable: true },
    actions: {
      resolvePass: TournamentHelperV2.#onResolvePass
    }
  };

  static PARTS = {
    body: { template: "systems/got-rpg/templates/encounters/tournament-helper.hbs" }
  };

  #lastPass = null;

  async _prepareContext() {
    return { lastPass: this.#lastPass };
  }

  static async #onResolvePass(_event, target) {
    const form = target.closest("form");
    const attackerDegrees = Number(form.elements.attackerDegrees.value ?? 0);
    const defenderDegrees = Number(form.elements.defenderDegrees.value ?? 0);
    this.#lastPass = resolveJoustPass({ attackerDegrees, defenderDegrees });
    this.render();
  }
}
