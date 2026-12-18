import { GOT_CONFIG } from "../config.mjs";
import { HouseFortuneDialogV2 } from "../house/house-fortune.mjs";
import { getResourceRatingKey } from "../house/house-rules.mjs";
import { HeraldryCreatorV2 } from "./heraldry-creator.mjs";
import {
  HouseCreatorV2,
  canRunHouseCreator,
  promptMinorHouseGenerator,
  promptRollHouseResources
} from "./house-creator.mjs";
import { assignHouseMemberRole, findRoleHolderId } from "./sheet-helpers.mjs";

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
      openHouseCreator: HouseSheetV2.#onOpenHouseCreator,
      rollResources: HouseSheetV2.#onRollResources,
      generateMinorHouse: HouseSheetV2.#onGenerateMinorHouse,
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
      ratingLabel: game.i18n.localize(getResourceRatingKey(key, system.resources[key]?.total ?? 0)),
      ...system.resources[key]
    }));

    context.canCreateHouse = canRunHouseCreator(this.actor);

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

    const linkedCharacters = (game.actors?.contents ?? [])
      .filter((a) => a.type === "character" && a.system?.house === this.actor.uuid);
    const validMemberIds = linkedCharacters.map((c) => c.id);
    const memberRoles = system.memberRoles ?? {};
    const currentHeadId = findRoleHolderId(memberRoles, "head", validMemberIds);

    const roleEntries = Object.entries(GOT_CONFIG.HOUSE_ROLES).map(([key, cfg]) => ({
      key,
      label: game.i18n.localize(cfg.label),
      unique: Boolean(cfg.unique)
    }));

    context.houseMembers = linkedCharacters
      .map((c) => {
        const assignedRole = memberRoles[c.id] && memberRoles[c.id] in GOT_CONFIG.HOUSE_ROLES
          ? memberRoles[c.id]
          : "";
        return {
          id: c.id,
          uuid: c.uuid,
          name: c.name,
          img: c.img,
          playerName: c.system?.playerName || "",
          role: assignedRole,
          isHead: assignedRole === "head",
          roleOptions: roleEntries.map((r) => ({
            key: r.key,
            label: r.label,
            selected: assignedRole === r.key,
            disabled: r.unique && Boolean(currentHeadId) && currentHeadId !== c.id
          }))
        };
      })
      .sort((a, b) => {
        if (a.isHead !== b.isHead) return a.isHead ? -1 : 1;
        return a.name.localeCompare(b.name);
      });

    return context;
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    const roleSelects = this.element?.querySelectorAll?.("[data-member-role-select]") ?? [];
    for (const select of roleSelects) {
      select.addEventListener("change", (event) => {
        event.stopPropagation();
        this.#onChangeMemberRole(event);
      });
    }
  }

  async #onChangeMemberRole(event) {
    const select = event.currentTarget;
    const actorId = select?.dataset?.actorId;
    if (!actorId) return;

    const chosenRole = select.value ?? "";
    const linkedCharacters = (game.actors?.contents ?? [])
      .filter((a) => a.type === "character" && a.system?.house === this.actor.uuid);
    const validMemberIds = linkedCharacters.map((c) => c.id);
    const currentRoles = this.actor.system.memberRoles ?? {};

    const result = assignHouseMemberRole(currentRoles, actorId, chosenRole, validMemberIds);
    if (!result.ok) {
      select.value = currentRoles[actorId] ?? "";
      if (result.reason === "uniqueRoleTaken") {
        ui.notifications?.warn(game.i18n.localize("GOT.Sheets.House.OnlyOneLordWarning"));
      }
      return;
    }

    const headActor = result.headId ? linkedCharacters.find((c) => c.id === result.headId) : null;
    await this.actor.update({
      "system.==memberRoles": result.memberRoles,
      "system.members.head": headActor?.uuid ?? null
    });
  }

  static async #onRollFortune() {
    return HouseFortuneDialogV2.prompt(this.actor);
  }

  static #onOpenHouseCreator() {
    if (!canRunHouseCreator(this.actor)) {
      ui.notifications?.warn(game.i18n.localize("GOT.HouseCreator.LockedWarning"));
      return;
    }
    new HouseCreatorV2({ actor: this.actor }).render(true);
  }

  static async #onRollResources() {
    return promptRollHouseResources(this.actor);
  }

  static async #onGenerateMinorHouse() {
    return promptMinorHouseGenerator({ liegeHouse: this.actor });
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
