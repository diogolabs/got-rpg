import { GOT_CONFIG } from "../config.mjs";
import { GotRoll } from "../rolls/got-roll.mjs";
import { HeraldryCreatorV2 } from "./heraldry-creator.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;

const RESOURCE_ORDER = ["defense", "influence", "law", "power", "population", "wealth", "lands"];

export class HouseSheetV2 extends HandlebarsApplicationMixin(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["got-rpg", "sheet", "actor", "house"],
    position: { width: 920, height: 820 },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: {
      rollFortune: HouseSheetV2.#onRollFortune,
      editCoatOfArms: HouseSheetV2.#onEditCoatOfArms,
      openMember: HouseSheetV2.#onOpenMember,
      createItem: HouseSheetV2.#onCreateItem,
      editItem: HouseSheetV2.#onEditItem,
      deleteItem: HouseSheetV2.#onDeleteItem
    }
  };

  static PARTS = {
    sheet: {
      template: "systems/got-rpg/templates/actors/house-sheet.hbs",
      scrollable: [".got-house-scroll"]
    }
  };

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const system = this.actor.system;

    context.actor = this.actor;
    context.system = system;

    const allKeys = Object.keys(GOT_CONFIG.HOUSE_RESOURCES);
    const orderedKeys = [
      ...RESOURCE_ORDER.filter((k) => k in GOT_CONFIG.HOUSE_RESOURCES),
      ...allKeys.filter((k) => !RESOURCE_ORDER.includes(k))
    ];

    context.resources = orderedKeys.map((key) => ({
      key,
      label: game.i18n.localize(GOT_CONFIG.HOUSE_RESOURCES[key].label),
      ...system.resources[key]
    }));

    const items = this.actor.items.contents;
    const holdings = items.filter((i) => i.type === "holding");
    context.holdings = holdings;
    context.defenseHoldings = holdings.filter((h) => h.system.resource === "defense");
    context.influenceHoldings = holdings.filter((h) =>
      ["influence", "law", "population"].includes(h.system.resource)
    );
    context.wealthHoldings = holdings.filter((h) => h.system.resource === "wealth");
    context.landsHoldings = holdings.filter((h) => h.system.resource === "lands");
    context.powerHoldings = holdings.filter((h) => h.system.resource === "power");

    context.events = items.filter((i) => i.type === "event");

    context.houseMembers = (game.actors?.contents ?? [])
      .filter((a) => a.type === "character" && a.system?.house === this.actor.uuid)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((c) => ({
        id: c.id,
        uuid: c.uuid,
        name: c.name,
        img: c.img,
        playerName: c.system?.playerName || ""
      }));

    return context;
  }

  static async #onRollFortune() {
    const pool = Math.max(1, Number(this.actor.system.resources.status?.total ?? this.actor.system.resources.influence?.total ?? 2));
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

  static #onOpenMember(_event, target) {
    const actorId = target.dataset.actorId;
    if (!actorId) return;
    game.actors?.get(actorId)?.sheet?.render(true);
  }

  static async #onCreateItem(_event, target) {
    const type = target.dataset.type;
    if (!type) return;
    const name = game.i18n.localize(`TYPES.Item.${type}`);
    const itemData = { name, type };
    if (type === "holding" && target.dataset.resource) {
      itemData.system = { resource: target.dataset.resource };
    }
    const [created] = await this.actor.createEmbeddedDocuments("Item", [itemData]);
    created?.sheet.render(true);
  }

  static #onEditItem(_event, target) {
    this.actor.items.get(target.dataset.itemId)?.sheet.render(true);
  }

  static async #onDeleteItem(_event, target) {
    await this.actor.items.get(target.dataset.itemId)?.delete();
  }
}
