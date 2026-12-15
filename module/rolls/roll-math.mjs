/**
 * Pure roll and damage calculation helpers for Guerra dos Tronos RPG.
 * Kept free of Foundry globals so they can be unit-tested directly in Node.
 */

/**
 * Computes Degrees of Success according to Chapter 2 of GdT RPG.
 * @param {number} total - Total roll result.
 * @param {number} difficulty - Target Difficulty (TN).
 * @returns {{ success: boolean, degrees: number, labelKey: string }}
 */
export function computeDegreesOfSuccess(total, difficulty) {
  const numTotal = Number(total) || 0;
  const numDiff = Number(difficulty) || 0;

  if (numTotal < numDiff) {
    return {
      success: false,
      degrees: 0,
      labelKey: "GOT.Rolls.Failure"
    };
  }

  const degrees = Math.floor((numTotal - numDiff) / 5) + 1;
  let labelKey = "GOT.Rolls.Degree4Plus";
  if (degrees === 1) labelKey = "GOT.Rolls.Degree1";
  else if (degrees === 2) labelKey = "GOT.Rolls.Degree2";
  else if (degrees === 3) labelKey = "GOT.Rolls.Degree3";

  return {
    success: true,
    degrees,
    labelKey
  };
}

/**
 * Builds a Foundry Roll formula for Chronicle System (Xd6 keep highest).
 * @param {object} params
 * @param {number} params.pool - Base ability rank (kept dice before penalties).
 * @param {number} [params.bonusDice=0] - Specialty/bonus dice added to rolled pool.
 * @param {number} [params.dicePenalty=0] - Dice removed from kept dice (e.g. wounds).
 * @param {number} [params.rerollOnes=0] - If > 0, reroll 1s.
 * @param {number} [params.modifier=0] - Flat numeric modifier added to result.
 * @returns {{ valid: boolean, kept: number, totalDice: number, formula: string }}
 */
export function buildRollFormula({
  pool,
  bonusDice = 0,
  dicePenalty = 0,
  rerollOnes = 0,
  modifier = 0
}) {
  const basePool = Math.max(0, Number(pool) || 0);
  const bonus = Math.max(0, Number(bonusDice) || 0);
  const penalty = Math.max(0, Number(dicePenalty) || 0);
  const mod = Number(modifier) || 0;

  const kept = Math.max(0, basePool - penalty);
  if (kept <= 0) {
    return { valid: false, kept: 0, totalDice: 0, formula: "" };
  }

  const totalDice = Math.max(1, basePool) + bonus;
  const rerollPart = Number(rerollOnes) > 0 ? "r1" : "";
  const modPart = mod > 0 ? ` + ${mod}` : mod < 0 ? ` - ${Math.abs(mod)}` : "";
  const formula = `${totalDice}d6${rerollPart}kh${kept}${modPart}`;

  return {
    valid: true,
    kept,
    totalDice,
    formula
  };
}

/**
 * Evaluates a weapon damage formula using canonical ability keys.
 * Examples: "athletics + 1", "athletics", "athletics - 1", "3".
 * @param {string|number} damageFormula
 * @param {Record<string, { rank?: number }>} abilities
 * @param {object} [options]
 * @param {boolean} [options.isTwoHanded=false]
 * @param {boolean} [options.isAdaptable=false]
 * @returns {number}
 */
export function evaluateWeaponDamage(
  damageFormula,
  abilities = {},
  { isTwoHanded = false, isAdaptable = false } = {}
) {
  const raw = String(damageFormula ?? "0").trim();
  let total = 0;

  if (raw.length > 0) {
    const match = raw.match(/^([a-zA-Z]+)?\s*([+-]\s*\d+)?$/);
    if (match) {
      const abilityKey = match[1];
      const flatPart = match[2] ? Number(match[2].replace(/\s+/g, "")) : 0;
      const abilityRank = abilityKey ? Number(abilities[abilityKey]?.rank ?? 0) : 0;
      total = abilityRank + flatPart;
    } else if (!Number.isNaN(Number(raw))) {
      total = Number(raw);
    }
  }

  if (isAdaptable && isTwoHanded) {
    total += 1;
  }

  return Math.max(1, total);
}
