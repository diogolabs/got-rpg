import { GOT_CONFIG } from "../config.mjs";
import { GotRoll } from "../rolls/got-roll.mjs";
import { HeraldryCreatorV2 } from "./heraldry-creator.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;

export class HouseSheetV2 extends HandlebarsApplicationMixin(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["got-rpg", "sheet", "actor", "house"],
    position: { width: 760, height: 640 },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: {
      rollFortune: HouseSheetV2.#onRollFortune,
      editCoatOfArms: HouseSheetV2.#onEditCoatOfArms,
      createItem: HouseSheetV2.#onCreateItem,
      editItem: HouseSheetV2.#onEditItem,
      deleteItem: HouseSheetV2.#onDeleteItem
    }
  };

  static PARTS = {
    sheet: {
      template: "systems/got-rpg/templates/actors/house-sheet.hbs"
    }
  };

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const system = this.actor.system;

    context.actor = this.actor;
    context.system = system;
    context.resources = Object.entries(GOT_CONFIG.HOUSE_RESOURCES).map(([key, cfg]) => ({
      key,
      label: game.i18n.localize(cfg.label),
      ...system.resources[key]
    }));

    const items = this.actor.items.contents;
    context.holdings = items.filter((i) => i.type === "holding");
    context.events = items.filter((i) => i.type === "event");
    return context;
  }

  static async #onRollFortune() {
    const pool = Math.max(1, Number(this.actor.system.resources.status?.total ?? 2));
    const modifier = Number(this.actor.system.fortuneModifier ?? 0);
    const roll = new GotRoll(game.i18n.localize("GOT.Sheets.House.RollFortune"), {
      pool,
      modifier,
      difficulty: 9
    });
    return roll.execute(this.actor);
  }

  static #onEditCoatOfArms() {
    new HeraldryCreatorV2({ actor: this.actor }).render(true);
  }

  static async #onCreateItem(_event, target) {
    const type = target.dataset.type;
    if (!type) return;
    const name = game.i18n.localize(`TYPES.Item.${type}`);
    const [created] = await this.actor.createEmbeddedDocuments("Item", [{ name, type }]);
    created?.sheet.render(true);
  }

  static #onEditItem(_event, target) {
    this.actor.items.get(target.dataset.itemId)?.sheet.render(true);
  }

  static async #onDeleteItem(_event, target) {
    await this.actor.items.get(target.dataset.itemId)?.delete();
  }
}
