import { GOT_CONFIG } from "../config.mjs";
import { GotRoll } from "../rolls/got-roll.mjs";
import { RollDialogV2 } from "../rolls/roll-dialog.mjs";
import { computeWeaponAttackParams, matchCharacterSpecialty } from "../rolls/roll-math.mjs";

export class GotActor extends Actor {
  /**
   * Rolls an ability (and optional specialty) for this actor.
   * @param {string} abilityKey
   * @param {string|number|null} [specialtyRef=null]
   * @param {object} [options]
   * @param {boolean} [options.showDialog=true]
   * @param {number} [options.difficulty=9]
   * @param {number} [options.bonusDice=0]
   * @param {number} [options.dicePenalty=0]
   * @param {number} [options.modifier=0]
   * @param {string} [options.title]
   * @returns {Promise<ChatMessage|null>}
   */
  async rollAbility(abilityKey, specialtyRef = null, options = {}) {
    const abilityData = this.system.abilities?.[abilityKey];
    if (!abilityData) return null;

    const localize = (k) => game.i18n.localize(k);
    const pool = Number(abilityData.rank ?? 2) + Number(abilityData.modifier ?? 0);
    let bonusDice = Number(options.bonusDice ?? 0);
    let spec = null;
    if (specialtyRef !== null && specialtyRef !== undefined && specialtyRef !== "" && Array.isArray(abilityData.specialties)) {
      if (typeof specialtyRef === "number" || /^\d+$/.test(String(specialtyRef))) {
        spec = abilityData.specialties[Number(specialtyRef)] ?? null;
      } else {
        spec = matchCharacterSpecialty(abilityData.specialties, specialtyRef, localize);
      }
      if (spec) bonusDice += Number(spec.rank ?? 0);
    }

    const dicePenalty = Number(this.system.penalties?.dicePenalty ?? 0) + Number(options.dicePenalty ?? 0);
    const baseMod = Number(this.system.penalties?.testModifier ?? 0) + Number(options.modifier ?? 0);

    const abilityLabel = localize(GOT_CONFIG.ABILITIES[abilityKey]?.label ?? abilityKey);
    const specLabel = spec
      ? (spec.label?.trim() || (spec.key ? localize(`GOT.Specialties.${spec.key}`) : ""))
      : (typeof specialtyRef === "string" && specialtyRef
          ? (game.i18n.has(`GOT.Specialties.${specialtyRef}`) ? localize(`GOT.Specialties.${specialtyRef}`) : specialtyRef)
          : "");
    const title = options.title || (specLabel ? `${abilityLabel} (${specLabel})` : abilityLabel);

    let params = {
      pool,
      bonusDice,
      dicePenalty,
      rerollOnes: 0,
      modifier: baseMod,
      difficulty: Number(options.difficulty ?? 9)
    };

    if (options.showDialog !== false) {
      const dialogResult = await RollDialogV2.prompt({ title, ...params });
      if (!dialogResult) return null;
      params = dialogResult;
    }

    const roll = new GotRoll(title, params);
    return roll.execute(this);
  }

  /**
   * Rolls an attack with a weapon item, applying specialty bonus dice,
   * Chapter 9 weapon Training penalties, and Chapter 7 quality tier modifiers.
   * @param {Item} item
   * @param {object} [options]
   * @returns {Promise<ChatMessage|null>}
   */
  async rollWeapon(item, options = {}) {
    if (!item || item.type !== "weapon") return null;
    const abilityKey = item.system.abilityKey || "fighting";
    const abilityData = this.system.abilities?.[abilityKey];
    if (!abilityData) return null;

    const localize = (k) => game.i18n.localize(k);
    const pool = Number(abilityData.rank ?? 2) + Number(abilityData.modifier ?? 0);
    const spec = matchCharacterSpecialty(abilityData.specialties ?? [], item.system.specialtyKey, localize);

    const attack = computeWeaponAttackParams({
      pool,
      specialtyRank: Number(spec?.rank ?? 0),
      training: Number(item.system.training ?? 0),
      qualityTier: item.system.qualityTier || "common",
      baseDicePenalty: Number(this.system.penalties?.dicePenalty ?? 0) + Number(options.dicePenalty ?? 0),
      baseModifier: Number(this.system.penalties?.testModifier ?? 0) + Number(options.modifier ?? 0)
    });

    const abilityLabel = localize(GOT_CONFIG.ABILITIES[abilityKey]?.label ?? abilityKey);
    const specLabel = spec
      ? (spec.label?.trim() || (spec.key ? localize(`GOT.Specialties.${spec.key}`) : ""))
      : (item.system.specialtyKey
          ? (game.i18n.has(`GOT.Specialties.${item.system.specialtyKey}`)
              ? localize(`GOT.Specialties.${item.system.specialtyKey}`)
              : item.system.specialtyKey)
          : "");
    const title = specLabel
      ? `${item.name} — ${abilityLabel} (${specLabel})`
      : `${item.name} — ${abilityLabel}`;

    let params = {
      pool: attack.pool,
      bonusDice: attack.bonusDice + Number(options.bonusDice ?? 0),
      dicePenalty: attack.dicePenalty,
      rerollOnes: 0,
      modifier: attack.modifier,
      difficulty: Number(options.difficulty ?? 9)
    };

    if (options.showDialog !== false) {
      const dialogResult = await RollDialogV2.prompt({ title, ...params });
      if (!dialogResult) return null;
      params = dialogResult;
    }

    const roll = new GotRoll(title, params);
    return roll.execute(this);
  }
}
