import { GOT_CONFIG } from "../config.mjs";
import {
  computeWeaponAttackParams,
  evaluateWeaponDamage,
  formatWeaponQualityLabel,
  hasWeaponQuality,
  matchCharacterSpecialty
} from "../rolls/roll-math.mjs";
import { normalizeCharacterSubmitData } from "./sheet-helpers.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;

function buildCountdownTrack(current, max) {
  const cur = Number(current ?? 0);
  const cap = Number(max ?? 0);
  const cells = [];
  for (let n = 21; n >= 1; n--) {
    cells.push({
      value: n,
      active: n <= cur,
      current: n === cur,
      exceedsMax: n > cap
    });
  }
  return cells;
}

function buildPenaltyBoxes(current, suffix = "") {
  const cur = Number(current ?? 0);
  const boxes = [];
  for (let n = 1; n <= 7; n++) {
    boxes.push({
      value: n,
      label: `-${n}${suffix}`,
      checked: n <= cur
    });
  }
  return boxes;
}

export class CharacterSheetV2 extends HandlebarsApplicationMixin(ActorSheetV2) {
  #addingSpecialtyFor = null;

  static DEFAULT_OPTIONS = {
    classes: ["got-rpg", "sheet", "actor", "character"],
    position: { width: 980, height: 820 },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: {
      rollAbility: CharacterSheetV2.#onRollAbility,
      rollSpecialty: CharacterSheetV2.#onRollSpecialty,
      rollWeapon: CharacterSheetV2.#onRollWeapon,
      openAddSpecialty: CharacterSheetV2.#onOpenAddSpecialty,
      saveSpecialty: CharacterSheetV2.#onSaveSpecialty,
      cancelAddSpecialty: CharacterSheetV2.#onCancelAddSpecialty,
      deleteSpecialty: CharacterSheetV2.#onDeleteSpecialty,
      setHealth: CharacterSheetV2.#onSetHealth,
      setComposure: CharacterSheetV2.#onSetComposure,
      setFrustration: CharacterSheetV2.#onSetFrustration,
      setInjuries: CharacterSheetV2.#onSetInjuries,
      setWounds: CharacterSheetV2.#onSetWounds,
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
        { id: "front", label: "GOT.Sheets.Tabs.FrontPage" },
        { id: "back", label: "GOT.Sheets.Tabs.BackPage" }
      ],
      initial: "front"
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
          isLanguage: key === "language",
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

    const houseActors = (game.actors?.contents ?? []).filter((a) => a.type === "house");
    context.houses = houseActors.map((h) => ({
      uuid: h.uuid,
      name: h.name,
      selected: h.uuid === system.house
    }));

    const selectedHouse = houseActors.find((h) => h.uuid === system.house) ?? null;
    context.linkedHouse = selectedHouse
      ? {
          name: selectedHouse.name,
          img: selectedHouse.img,
          motto: selectedHouse.system?.motto ?? ""
        }
      : null;

    context.composureTrack = buildCountdownTrack(system.intrigue.composure.value, system.intrigue.composure.max);
    context.healthTrack = buildCountdownTrack(system.combat.health.value, system.combat.health.max);
    context.frustrationBoxes = buildPenaltyBoxes(system.intrigue.frustration, "D");
    context.injuryBoxes = buildPenaltyBoxes(system.combat.injuries, "");
    context.woundBoxes = buildPenaltyBoxes(system.combat.wounds, "D");

    const localize = (k) => game.i18n.localize(k);
    const items = this.actor.items.contents;
    const strengthSpec = matchCharacterSpecialty(
      system.abilities.athletics?.specialties ?? [],
      "strength",
      localize
    );
    const strengthRank = Number(strengthSpec?.rank ?? 0);

    context.weapons = items
      .filter((i) => i.type === "weapon")
      .map((w) => {
        const isAdaptable = hasWeaponQuality(w.system.qualities, "adaptable");
        const isPowerful = hasWeaponQuality(w.system.qualities, "powerful");
        const isTwoHanded = w.system.equippedState === "twoHanded";
        const abData = system.abilities[w.system.abilityKey] ?? { rank: 2, modifier: 0, specialties: [] };
        const pool = Number(abData.rank ?? 2) + Number(abData.modifier ?? 0);
        const spec = matchCharacterSpecialty(abData.specialties ?? [], w.system.specialtyKey, localize);

        const attack = computeWeaponAttackParams({
          pool,
          specialtyRank: Number(spec?.rank ?? 0),
          training: Number(w.system.training ?? 0),
          qualityTier: w.system.qualityTier || "common"
        });

        const qualityLabels = (w.system.qualities ?? [])
          .map((q) => formatWeaponQualityLabel(q, localize))
          .filter(Boolean);
        if (w.system.qualityTier && w.system.qualityTier !== "common") {
          const tierCfg = GOT_CONFIG.WEAPON_QUALITY_TIERS[w.system.qualityTier];
          if (tierCfg) qualityLabels.unshift(localize(tierCfg.label));
        }
        const qualitiesText = qualityLabels.join(", ");

        const rawDamage = evaluateWeaponDamage(
          {
            damageAbility: w.system.damageAbility,
            damageModifier: w.system.damageModifier,
            damageFormula: w.system.damageFormula
          },
          system.abilities,
          {
            isAdaptable,
            isTwoHanded,
            qualityTier: w.system.qualityTier || "common",
            powerfulBonus: isPowerful ? strengthRank : 0
          }
        );

        const stateKey =
          w.system.equippedState && GOT_CONFIG.EQUIPPED_STATES[w.system.equippedState]
            ? w.system.equippedState
            : "owned";
        const stateCfg = GOT_CONFIG.EQUIPPED_STATES[stateKey];

        return {
          id: w.id,
          name: w.name,
          img: w.img,
          system: w.system,
          testLabel: attack.testLabel,
          qualitiesText,
          equippedState: stateKey,
          equippedLabel: localize(stateCfg.label),
          equippedIcon: stateCfg.icon,
          computedDamage: rawDamage > 0 ? rawDamage : "—"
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
    return this.actor.rollAbility(abilityKey, null, { showDialog: !event.shiftKey });
  }

  static async #onRollSpecialty(event, target) {
    const abilityKey = target.dataset.ability;
    const index = Number(target.dataset.index);
    return this.actor.rollAbility(abilityKey, index, { showDialog: !event.shiftKey });
  }

  static async #onRollWeapon(event, target) {
    const item = this.actor.items.get(target.dataset.itemId);
    if (!item) return null;
    return this.actor.rollWeapon(item, {
      showDialog: !event.shiftKey
    });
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

  static async #onSetHealth(_event, target) {
    const clicked = Number(target.dataset.value);
    if (!Number.isFinite(clicked)) return;
    const current = Number(this.actor.system.combat.health.value ?? 0);
    const next = current === clicked ? Math.max(0, clicked - 1) : clicked;
    await this.actor.update({ "system.combat.health.value": next });
  }

  static async #onSetComposure(_event, target) {
    const clicked = Number(target.dataset.value);
    if (!Number.isFinite(clicked)) return;
    const current = Number(this.actor.system.intrigue.composure.value ?? 0);
    const next = current === clicked ? Math.max(0, clicked - 1) : clicked;
    await this.actor.update({ "system.intrigue.composure.value": next });
  }

  static async #onSetFrustration(_event, target) {
    const clicked = Number(target.dataset.value);
    if (!Number.isFinite(clicked)) return;
    const current = Number(this.actor.system.intrigue.frustration ?? 0);
    const next = current === clicked ? Math.max(0, clicked - 1) : clicked;
    await this.actor.update({ "system.intrigue.frustration": next });
  }

  static async #onSetInjuries(_event, target) {
    const clicked = Number(target.dataset.value);
    if (!Number.isFinite(clicked)) return;
    const current = Number(this.actor.system.combat.injuries ?? 0);
    const next = current === clicked ? Math.max(0, clicked - 1) : clicked;
    await this.actor.update({ "system.combat.injuries": next });
  }

  static async #onSetWounds(_event, target) {
    const clicked = Number(target.dataset.value);
    if (!Number.isFinite(clicked)) return;
    const current = Number(this.actor.system.combat.wounds ?? 0);
    const next = current === clicked ? Math.max(0, clicked - 1) : clicked;
    await this.actor.update({ "system.combat.wounds": next });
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
    const order = ["owned", "carried", "mainHand", "offHand", "twoHanded"];
    const currentIdx = order.indexOf(item.system.equippedState);
    const nextIdx = currentIdx >= 0 ? (currentIdx + 1) % order.length : 1;
    await item.update({ "system.equippedState": order[nextIdx] });
  }

  static async #onToggleArmorEquip(_event, target) {
    const item = this.actor.items.get(target.dataset.itemId);
    if (!item) return;
    await item.update({ "system.equipped": !item.system.equipped });
  }
}
