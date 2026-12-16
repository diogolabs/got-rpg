import { GOT_CONFIG } from "../config.mjs";
import { evaluateWeaponDamage } from "../rolls/roll-math.mjs";
import { normalizeCharacterSubmitData } from "./sheet-helpers.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;

export class CharacterSheetV2 extends HandlebarsApplicationMixin(ActorSheetV2) {
  #addingSpecialtyFor = null;

  static DEFAULT_OPTIONS = {
    classes: ["got-rpg", "sheet", "actor", "character"],
    position: { width: 820, height: 720 },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: {
      rollAbility: CharacterSheetV2.#onRollAbility,
      rollSpecialty: CharacterSheetV2.#onRollSpecialty,
      openAddSpecialty: CharacterSheetV2.#onOpenAddSpecialty,
      saveSpecialty: CharacterSheetV2.#onSaveSpecialty,
      cancelAddSpecialty: CharacterSheetV2.#onCancelAddSpecialty,
      deleteSpecialty: CharacterSheetV2.#onDeleteSpecialty,
      createItem: CharacterSheetV2.#onCreateItem,
      editItem: CharacterSheetV2.#onEditItem,
      deleteItem: CharacterSheetV2.#onDeleteItem,
      cycleWeaponEquip: CharacterSheetV2.#onCycleWeaponEquip,
      toggleArmorEquip: CharacterSheetV2.#onToggleArmorEquip
    }
  };

  static PARTS = {
    sheet: {
      template: "systems/got-rpg/templates/actors/character-sheet.hbs",
      scrollable: [".got-tab-body"]
    }
  };

  static TABS = {
    primary: {
      tabs: [
        { id: "main", label: "GOT.Sheets.Tabs.Main" },
        { id: "combat", label: "GOT.Sheets.Tabs.Combat" },
        { id: "equipment", label: "GOT.Sheets.Tabs.Equipment" },
        { id: "bio", label: "GOT.Sheets.Tabs.BioAppearance" }
      ],
      initial: "main"
    }
  };

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const system = this.actor.system;

    context.actor = this.actor;
    context.system = system;
    context.tabs = this._prepareTabs("primary");

    const lang = game.i18n.lang || "pt-BR";
    context.abilities = Object.entries(GOT_CONFIG.ABILITIES)
      .map(([key, cfg]) => {
        const data = system.abilities[key] ?? { rank: 2, modifier: 0, specialties: [] };
        const specList = data.specialties ?? [];
        return {
          key,
          label: game.i18n.localize(cfg.label),
          rank: data.rank,
          modifier: data.modifier,
          isAddingSpecialty: this.#addingSpecialtyFor === key,
          specialties: specList.map((s, idx) => ({
            ...s,
            index: idx,
            displayLabel: s.label?.trim() || (s.key ? game.i18n.localize(`GOT.Specialties.${s.key}`) : ""),
            isLast: idx === specList.length - 1
          }))
        };
      })
      .sort((a, b) => a.label.localeCompare(b.label, lang));

    context.houses = (game.actors?.contents ?? [])
      .filter((a) => a.type === "house")
      .map((h) => ({
        uuid: h.uuid,
        name: h.name,
        selected: h.uuid === system.house
      }));

    const items = this.actor.items.contents;
    context.weapons = items
      .filter((i) => i.type === "weapon")
      .map((w) => {
        const isAdaptable = w.system.qualities.includes("adaptable");
        const isTwoHanded = w.system.equippedState === "twoHanded";
        return {
          id: w.id,
          name: w.name,
          img: w.img,
          system: w.system,
          equippedLabel: game.i18n.localize(GOT_CONFIG.EQUIPPED_STATES[w.system.equippedState]?.label ?? ""),
          computedDamage: evaluateWeaponDamage(w.system.damageFormula, system.abilities, {
            isAdaptable,
            isTwoHanded
          })
        };
      });

    context.armors = items.filter((i) => i.type === "armor");
    context.equipments = items.filter((i) => i.type === "equipment");
    context.poisons = items.filter((i) => i.type === "poison");
    context.benefits = items.filter((i) => i.type === "benefit");
    context.drawbacks = items.filter((i) => i.type === "drawback");

    context.dispositions = Object.entries(GOT_CONFIG.DISPOSITIONS).map(([key, def]) => ({
      key,
      label: game.i18n.localize(def.label),
      dr: def.dr,
      selected: key === system.intrigue.disposition
    }));
    context.currentDispositionDr = GOT_CONFIG.DISPOSITIONS[system.intrigue.disposition]?.dr ?? 4;

    return context;
  }

  _processFormData(event, form, formData) {
    const submitData = super._processFormData(event, form, formData);
    return normalizeCharacterSubmitData(submitData);
  }

  static async #onRollAbility(event, target) {
    const abilityKey = target.dataset.ability;
    return this.actor.rollAbility(abilityKey, null, { showDialog: event.shiftKey });
  }

  static async #onRollSpecialty(event, target) {
    const abilityKey = target.dataset.ability;
    const index = Number(target.dataset.index);
    return this.actor.rollAbility(abilityKey, index, { showDialog: event.shiftKey });
  }

  static #onOpenAddSpecialty(_event, target) {
    this.#addingSpecialtyFor = target.dataset.ability ?? null;
    this.render();
  }

  static #onCancelAddSpecialty() {
    this.#addingSpecialtyFor = null;
    this.render();
  }

  static async #onSaveSpecialty(_event, target) {
    const abilityKey = target.dataset.ability;
    if (!abilityKey || !GOT_CONFIG.ABILITIES[abilityKey]) return;

    const nameInput = this.element?.querySelector("[data-specialty-name]");
    const rankInput = this.element?.querySelector("[data-specialty-rank]");
    const name = String(nameInput?.value ?? "").trim();
    if (!name) return;

    const rank = Math.max(1, Number(rankInput?.value ?? 1) || 1);
    const current = foundry.utils.deepClone(this.actor.system.abilities[abilityKey]?.specialties ?? []);
    current.push({ key: "", label: name, rank });
    this.#addingSpecialtyFor = null;
    await this.actor.update({ [`system.abilities.${abilityKey}.specialties`]: current });
  }

  static async #onDeleteSpecialty(_event, target) {
    const abilityKey = target.dataset.ability;
    const index = Number(target.dataset.index);
    const current = foundry.utils.deepClone(this.actor.system.abilities[abilityKey]?.specialties ?? []);
    current.splice(index, 1);
    await this.actor.update({ [`system.abilities.${abilityKey}.specialties`]: current });
  }

  static async #onCreateItem(_event, target) {
    const type = target.dataset.type;
    if (!type) return;
    const name = game.i18n.localize(`TYPES.Item.${type}`);
    const [created] = await this.actor.createEmbeddedDocuments("Item", [{ name, type }]);
    created?.sheet.render(true);
  }

  static #onEditItem(_event, target) {
    const item = this.actor.items.get(target.dataset.itemId);
    item?.sheet.render(true);
  }

  static async #onDeleteItem(_event, target) {
    const item = this.actor.items.get(target.dataset.itemId);
    await item?.delete();
  }

  static async #onCycleWeaponEquip(_event, target) {
    const item = this.actor.items.get(target.dataset.itemId);
    if (!item) return;
    const order = ["unequipped", "mainHand", "offHand", "twoHanded"];
    const nextIdx = (order.indexOf(item.system.equippedState) + 1) % order.length;
    await item.update({ "system.equippedState": order[nextIdx] });
  }

  static async #onToggleArmorEquip(_event, target) {
    const item = this.actor.items.get(target.dataset.itemId);
    if (!item) return;
    await item.update({ "system.equipped": !item.system.equipped });
  }
}
