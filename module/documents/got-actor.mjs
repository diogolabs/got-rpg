import { GOT_CONFIG } from "../config.mjs";
import { GotRoll } from "../rolls/got-roll.mjs";
import { RollDialogV2 } from "../rolls/roll-dialog.mjs";

export class GotActor extends Actor {
  /**
   * Rolls an ability (and optional specialty) for this actor.
   * @param {string} abilityKey
   * @param {string|null} [specialtyKey=null]
   * @param {object} [options]
   * @param {boolean} [options.showDialog=false]
   * @param {number} [options.difficulty=9]
   * @param {number} [options.bonusDice=0]
   * @param {number} [options.modifier=0]
   * @returns {Promise<ChatMessage|null>}
   */
  async rollAbility(abilityKey, specialtyRef = null, options = {}) {
    const abilityData = this.system.abilities?.[abilityKey];
    if (!abilityData) return null;

    const pool = Number(abilityData.rank ?? 2) + Number(abilityData.modifier ?? 0);
    let bonusDice = Number(options.bonusDice ?? 0);
    let spec = null;
    if (specialtyRef !== null && specialtyRef !== undefined && specialtyRef !== "" && Array.isArray(abilityData.specialties)) {
      if (typeof specialtyRef === "number" || /^\d+$/.test(String(specialtyRef))) {
        spec = abilityData.specialties[Number(specialtyRef)] ?? null;
      } else {
        spec = abilityData.specialties.find((s) => s.key === specialtyRef || s.label === specialtyRef) ?? null;
      }
      if (spec) bonusDice += Number(spec.rank ?? 0);
    }

    const dicePenalty = Number(this.system.penalties?.dicePenalty ?? 0);
    const baseMod = Number(this.system.penalties?.testModifier ?? 0) + Number(options.modifier ?? 0);

    const abilityLabel = game.i18n.localize(GOT_CONFIG.ABILITIES[abilityKey]?.label ?? abilityKey);
    const specLabel = spec
      ? (spec.label?.trim() || (spec.key ? game.i18n.localize(`GOT.Specialties.${spec.key}`) : ""))
      : (typeof specialtyRef === "string" && specialtyRef ? game.i18n.localize(`GOT.Specialties.${specialtyRef}`) : "");
    const title = specLabel ? `${abilityLabel} (${specLabel})` : abilityLabel;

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
}
