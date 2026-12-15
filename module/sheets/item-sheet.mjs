import { GOT_CONFIG } from "../config.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;

export class GotItemSheetV2 extends HandlebarsApplicationMixin(ItemSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["got-rpg", "sheet", "item"],
    position: { width: 560, height: 520 },
    window: { resizable: true },
    form: { submitOnChange: true }
  };

  static PARTS = {
    sheet: {
      template: "systems/got-rpg/templates/items/item-sheet.hbs"
    }
  };

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const system = this.item.system;
    context.item = this.item;
    context.system = system;
    context.type = this.item.type;
    context.typeLabel = game.i18n.localize(`TYPES.Item.${this.item.type}`);

    context.isWeapon = this.item.type === "weapon";
    context.isArmor = this.item.type === "armor";
    context.isEquipment = this.item.type === "equipment";
    context.isPoison = this.item.type === "poison";
    context.isBenefit = this.item.type === "benefit";
    context.isDrawback = this.item.type === "drawback";
    context.isHolding = this.item.type === "holding";
    context.isEvent = this.item.type === "event";

    if (context.isWeapon) {
      context.abilities = Object.entries(GOT_CONFIG.ABILITIES).map(([key, cfg]) => ({
        key,
        label: game.i18n.localize(cfg.label),
        selected: key === system.abilityKey
      }));
      context.equippedStates = Object.entries(GOT_CONFIG.EQUIPPED_STATES).map(([key, cfg]) => ({
        key,
        label: game.i18n.localize(cfg.label),
        selected: key === system.equippedState
      }));
    }

    if (context.isHolding || context.isEvent) {
      context.houseResources = Object.entries(GOT_CONFIG.HOUSE_RESOURCES).map(([key, cfg]) => ({
        key,
        label: game.i18n.localize(cfg.label),
        value: context.isEvent ? system.modifiers?.[key] ?? 0 : 0,
        selected: context.isHolding && key === system.resource
      }));
    }

    return context;
  }
}
