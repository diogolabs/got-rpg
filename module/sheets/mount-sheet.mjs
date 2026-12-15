import { GOT_CONFIG } from "../config.mjs";
import { GotRoll } from "../rolls/got-roll.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;

export class MountSheetV2 extends HandlebarsApplicationMixin(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["got-rpg", "sheet", "actor", "mount"],
    position: { width: 580, height: 500 },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: {
      rollMountAbility: MountSheetV2.#onRollMountAbility
    }
  };

  static PARTS = {
    sheet: {
      template: "systems/got-rpg/templates/actors/mount-sheet.hbs"
    }
  };

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const system = this.actor.system;
    context.actor = this.actor;
    context.system = system;
    context.abilities = Object.entries(system.abilities).map(([key, rank]) => ({
      key,
      label: game.i18n.localize(GOT_CONFIG.ABILITIES[key]?.label ?? key),
      rank
    }));
    return context;
  }

  static async #onRollMountAbility(_event, target) {
    const key = target.dataset.ability;
    const rank = Number(this.actor.system.abilities[key] ?? 2);
    const label = game.i18n.localize(GOT_CONFIG.ABILITIES[key]?.label ?? key);
    const roll = new GotRoll(label, { pool: rank, difficulty: 9 });
    return roll.execute(this.actor);
  }
}
