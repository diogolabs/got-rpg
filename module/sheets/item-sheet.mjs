import { GOT_CONFIG } from "../config.mjs";
import {
  normalizeText,
  normalizeWeaponQuality,
  parseDamageFormula
} from "../rolls/roll-math.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;

export class GotItemSheetV2 extends HandlebarsApplicationMixin(ItemSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["got-rpg", "sheet", "item"],
    position: { width: 580, height: 600 },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: {
      addWeaponQuality: GotItemSheetV2.#onAddWeaponQuality,
      removeWeaponQuality: GotItemSheetV2.#onRemoveWeaponQuality
    }
  };

  static PARTS = {
    sheet: {
      template: "systems/got-rpg/templates/items/item-sheet.hbs"
    }
  };

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const system = this.item.system;
    const lang = game.i18n.lang || "pt-BR";
    const localize = (k) => game.i18n.localize(k);

    context.item = this.item;
    context.system = system;
    context.type = this.item.type;
    context.typeLabel = localize(`TYPES.Item.${this.item.type}`);

    context.isWeapon = this.item.type === "weapon";
    context.isWeaponQuality = this.item.type === "weaponQuality";
    context.isArmor = this.item.type === "armor";
    context.isEquipment = this.item.type === "equipment";
    context.isPoison = this.item.type === "poison";
    context.isBenefit = this.item.type === "benefit";
    context.isDrawback = this.item.type === "drawback";
    context.isHolding = this.item.type === "holding";
    context.isEvent = this.item.type === "event";

    if (context.isWeapon) {
      const abilityKey = system.abilityKey || "fighting";
      const sortedAbilities = Object.entries(GOT_CONFIG.ABILITIES)
        .map(([key, cfg]) => ({
          key,
          label: localize(cfg.label)
        }))
        .sort((a, b) => a.label.localeCompare(b.label, lang));

      context.abilities = sortedAbilities.map((a) => ({
        ...a,
        selected: a.key === abilityKey
      }));

      // Damage ability + modifier (with fallback from legacy damageFormula)
      let damageAbility = system.damageAbility ?? "";
      let damageModifier = Number(system.damageModifier ?? 0);
      if (!damageAbility && damageModifier === 0 && system.damageFormula) {
        const parsed = parseDamageFormula(system.damageFormula);
        damageAbility = parsed.damageAbility;
        damageModifier = parsed.damageModifier;
      }
      context.damageModifier = damageModifier;
      context.damageAbilities = [
        {
          key: "",
          label: localize("GOT.Sheets.Item.DamageNone"),
          selected: damageAbility === ""
        },
        ...sortedAbilities.map((a) => ({
          ...a,
          selected: a.key === damageAbility
        }))
      ];

      // Quality tier (Table 7-4)
      const currentTier = system.qualityTier || "common";
      context.qualityTiers = Object.entries(GOT_CONFIG.WEAPON_QUALITY_TIERS).map(([key, cfg]) => ({
        key,
        label: localize(cfg.label),
        selected: key === currentTier
      }));

      // Equipped state
      const currentEquipped =
        system.equippedState && GOT_CONFIG.EQUIPPED_STATES[system.equippedState]
          ? system.equippedState
          : "owned";
      context.equippedStates = Object.entries(GOT_CONFIG.EQUIPPED_STATES).map(([key, cfg]) => ({
        key,
        label: localize(cfg.label),
        selected: key === currentEquipped
      }));

      // Specialty dropdown: actor's own specialties first, then standard localized specialties
      const currentSpec = String(system.specialtyKey ?? "").trim();
      const normCurrent = normalizeText(currentSpec);
      const localizedCurrent =
        currentSpec && game.i18n.has(`GOT.Specialties.${currentSpec}`)
          ? normalizeText(localize(`GOT.Specialties.${currentSpec}`))
          : "";

      let matchedAny = currentSpec === "";
      const actorSpecsRaw = this.item.parent?.system?.abilities?.[abilityKey]?.specialties ?? [];
      context.actorSpecialties = actorSpecsRaw
        .map((s) => {
          const displayName =
            s.label?.trim() || (s.key ? localize(`GOT.Specialties.${s.key}`) : "");
          if (!displayName) return null;
          const value = s.key || s.label.trim();
          const rank = Number(s.rank ?? 0);
          const normName = normalizeText(displayName);
          const isSelected =
            !matchedAny &&
            (value === currentSpec ||
              normName === normCurrent ||
              (localizedCurrent && normName === localizedCurrent));
          if (isSelected) matchedAny = true;
          return {
            value,
            label: `${displayName} (${rank}B)`,
            selected: isSelected
          };
        })
        .filter(Boolean);

      const standardKeys = GOT_CONFIG.ABILITIES[abilityKey]?.specialties ?? [];
      context.standardSpecialties = standardKeys
        .map((key) => {
          const label = localize(`GOT.Specialties.${key}`);
          const normLabel = normalizeText(label);
          const isSelected =
            !matchedAny && (key === currentSpec || normLabel === normCurrent);
          if (isSelected) matchedAny = true;
          return {
            value: key,
            label,
            selected: isSelected
          };
        })
        .sort((a, b) => a.label.localeCompare(b.label, lang));

      context.customSpecialty =
        !matchedAny && currentSpec
          ? {
              value: currentSpec,
              label: game.i18n.has(`GOT.Specialties.${currentSpec}`)
                ? localize(`GOT.Specialties.${currentSpec}`)
                : currentSpec
            }
          : null;

      // Weapon qualities list (editable + drag-and-drop)
      context.weaponQualities = (system.qualities ?? []).map((entry, index) => {
        const q = normalizeWeaponQuality(entry);
        const displayName =
          q.name ||
          (q.key && game.i18n.has(`GOT.WeaponQualities.${q.key}`)
            ? localize(`GOT.WeaponQualities.${q.key}`)
            : q.key);
        const plainDescription = q.description
          ? q.description.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
          : "";
        return {
          index,
          key: q.key,
          name: q.name,
          displayName,
          value: q.value,
          description: q.description,
          plainDescription
        };
      });

      context.availableQualities = Object.entries(GOT_CONFIG.WEAPON_QUALITIES)
        .map(([key, cfg]) => ({
          key,
          label: localize(cfg.label)
        }))
        .sort((a, b) => a.label.localeCompare(b.label, lang));
    }

    if (context.isWeaponQuality) {
      const sortedQualityKeys = Object.entries(GOT_CONFIG.WEAPON_QUALITIES)
        .map(([key, cfg]) => ({
          key,
          label: localize(cfg.label),
          selected: key === system.key
        }))
        .sort((a, b) => a.label.localeCompare(b.label, lang));

      context.canonicalQualityKeys = [
        {
          key: "",
          label: localize("GOT.Sheets.Item.CustomQuality"),
          selected: !system.key
        },
        ...sortedQualityKeys
      ];
    }

    if (context.isHolding || context.isEvent) {
      context.houseResources = Object.entries(GOT_CONFIG.HOUSE_RESOURCES).map(([key, cfg]) => ({
        key,
        label: localize(cfg.label),
        value: context.isEvent ? system.modifiers?.[key] ?? 0 : 0,
        selected: context.isHolding && key === system.resource
      }));
    }

    return context;
  }

  _onRender(context, options) {
    super._onRender(context, options);
    if (this.item.type !== "weapon") return;

    // Inline editing of weapon quality value
    this.element.querySelectorAll("[data-quality-value]").forEach((input) => {
      input.addEventListener("change", async (event) => {
        event.stopPropagation();
        const index = Number(input.dataset.index);
        if (!Number.isInteger(index) || index < 0) return;
        const current = (this.item.system.qualities ?? []).map((q) => normalizeWeaponQuality(q));
        if (!current[index]) return;
        current[index].value = String(input.value ?? "").trim();
        await this.item.update({ "system.qualities": current });
      });
    });

    // Drag & Drop support for Weapon Quality items from compendium or world
    const dropZone = this.element.querySelector("[data-weapon-qualities-dropzone]");
    if (dropZone) {
      dropZone.addEventListener("dragover", (event) => {
        event.preventDefault();
        dropZone.classList.add("is-dragover");
      });
      dropZone.addEventListener("dragleave", () => {
        dropZone.classList.remove("is-dragover");
      });
      dropZone.addEventListener("drop", async (event) => {
        event.preventDefault();
        event.stopPropagation();
        dropZone.classList.remove("is-dragover");
        await this.#handleQualityDrop(event);
      });
    }
  }

  async #handleQualityDrop(event) {
    let data = null;
    try {
      const TextEditorImpl = foundry.applications?.ux?.TextEditor?.implementation ?? TextEditor;
      data = TextEditorImpl.getDragEventData(event);
    } catch {
      try {
        data = JSON.parse(event.dataTransfer?.getData("text/plain") || "null");
      } catch {
        data = null;
      }
    }
    if (!data?.uuid) return;

    const dropped = await fromUuid(data.uuid);
    if (!dropped || dropped.type !== "weaponQuality") {
      ui.notifications?.warn(game.i18n.localize("GOT.Sheets.Item.DropQualityOnlyWarning"));
      return;
    }

    const newQuality = normalizeWeaponQuality({
      key: dropped.system?.key || "",
      name: dropped.name,
      value: dropped.system?.value || "",
      description: dropped.system?.description || "",
      uuid: dropped.uuid
    });

    const current = (this.item.system.qualities ?? []).map((q) => normalizeWeaponQuality(q));
    const existingIdx = current.findIndex(
      (q) =>
        (newQuality.key && q.key === newQuality.key) ||
        (!newQuality.key && normalizeText(q.name) === normalizeText(newQuality.name))
    );

    if (existingIdx >= 0) {
      current[existingIdx] = {
        ...current[existingIdx],
        ...newQuality,
        value: current[existingIdx].value || newQuality.value
      };
    } else {
      current.push(newQuality);
    }

    await this.item.update({ "system.qualities": current });
  }

  static async #onAddWeaponQuality() {
    const select = this.element?.querySelector("[data-add-quality-select]");
    const key = String(select?.value ?? "").trim();
    if (!key) return;

    const cfg = GOT_CONFIG.WEAPON_QUALITIES[key];
    const current = (this.item.system.qualities ?? []).map((q) => normalizeWeaponQuality(q));
    if (current.some((q) => q.key === key)) return;

    let name = cfg?.label ? game.i18n.localize(cfg.label) : key;
    let value = cfg?.defaultValue ?? "";
    let description = "";
    let uuid = "";

    // Try to pull full rule description from the Weapon Qualities compendium if available
    const pack = game.packs?.get("got-rpg.qualidades-armas");
    if (pack) {
      try {
        const docs = await pack.getDocuments();
        const match = docs.find((d) => d.system?.key === key);
        if (match) {
          name = match.name;
          value = match.system?.value || value;
          description = match.system?.description || "";
          uuid = match.uuid;
        }
      } catch {
        // Fallback to config label/defaultValue
      }
    }

    current.push({ key, name, value, description, uuid });
    await this.item.update({ "system.qualities": current });
  }

  static async #onRemoveWeaponQuality(_event, target) {
    const index = Number(target.dataset.index);
    if (!Number.isInteger(index) || index < 0) return;
    const current = (this.item.system.qualities ?? []).map((q) => normalizeWeaponQuality(q));
    current.splice(index, 1);
    await this.item.update({ "system.qualities": current });
  }
}
