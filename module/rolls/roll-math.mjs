/**
 * Pure roll, weapon training, weapon quality, and damage calculation helpers
 * for Guerra dos Tronos RPG. Kept free of Foundry globals so they can be
 * unit-tested directly in Node.
 */

const WEAPON_TIER_EFFECTS = Object.freeze({
  poor: { dicePenalty: 1, attackModifier: 0, damageModifier: 0 },
  common: { dicePenalty: 0, attackModifier: 0, damageModifier: 0 },
  superior: { dicePenalty: 0, attackModifier: 1, damageModifier: 0 },
  extraordinary: { dicePenalty: 0, attackModifier: 1, damageModifier: 1 }
});

/**
 * Normalizes a string for accent- and case-insensitive matching.
 * @param {string} str
 * @returns {string}
 */
export function normalizeText(str) {
  return String(str ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

/**
 * Normalizes a weapon quality entry (either a legacy string key or a structured object).
 * @param {string|object} entry
 * @returns {{ key: string, name: string, value: string, description: string, uuid: string }}
 */
export function normalizeWeaponQuality(entry) {
  if (typeof entry === "string") {
    return {
      key: entry.trim(),
      name: "",
      value: "",
      description: "",
      uuid: ""
    };
  }
  if (entry && typeof entry === "object") {
    return {
      key: String(entry.key ?? "").trim(),
      name: String(entry.name ?? "").trim(),
      value: String(entry.value ?? "").trim(),
      description: String(entry.description ?? ""),
      uuid: String(entry.uuid ?? "").trim()
    };
  }
  return { key: "", name: "", value: "", description: "", uuid: "" };
}

/**
 * Checks whether a weapon's qualities list contains the given canonical quality key.
 * Supports both legacy string arrays and structured quality objects.
 * @param {Array<string|object>} qualities
 * @param {string} key
 * @returns {boolean}
 */
export function hasWeaponQuality(qualities, key) {
  if (!Array.isArray(qualities) || !key) return false;
  return qualities.some((q) => normalizeWeaponQuality(q).key === key);
}

/**
 * Returns the numeric value of a weapon quality (e.g. bulk=2, defensive=+4).
 * Returns 0 if the quality is not present, or `fallbackIfPresent` if present with no number.
 * @param {Array<string|object>} qualities
 * @param {string} key
 * @param {number} [fallbackIfPresent=1]
 * @returns {number}
 */
export function getWeaponQualityNumericValue(qualities, key, fallbackIfPresent = 1) {
  if (!Array.isArray(qualities) || !key) return 0;
  const found = qualities.map(normalizeWeaponQuality).find((q) => q.key === key);
  if (!found) return 0;
  if (!found.value) return fallbackIfPresent;
  const parsed = Number(found.value.replace(/\s+/g, ""));
  return Number.isFinite(parsed) ? parsed : fallbackIfPresent;
}

/**
 * Formats a weapon quality for display (e.g. "Estilhaçadora 1", "Defensiva +2", "Recarga (Menor)").
 * @param {string|object} entry
 * @param {(key: string) => string} [localizeFn]
 * @returns {string}
 */
export function formatWeaponQualityLabel(entry, localizeFn = (k) => k) {
  const q = normalizeWeaponQuality(entry);
  let baseName = q.name;
  if (!baseName && q.key) {
    const i18nKey = `GOT.WeaponQualities.${q.key}`;
    const localized = localizeFn(i18nKey);
    baseName = localized && localized !== i18nKey ? localized : q.key;
  }
  if (!baseName) return "";
  if (!q.value) return baseName;
  if (q.key === "reload") {
    return `${baseName} (${q.value})`;
  }
  return `${baseName} ${q.value}`;
}

/**
 * Parses a legacy damageFormula string (e.g. "athletics + 1", "agility - 2", "3", "none")
 * into structured { damageAbility, damageModifier }.
 * @param {string|number} damageFormula
 * @returns {{ damageAbility: string, damageModifier: number }}
 */
export function parseDamageFormula(damageFormula) {
  const raw = String(damageFormula ?? "").trim();
  if (!raw || raw.toLowerCase() === "none" || raw === "—") {
    return { damageAbility: "", damageModifier: 0 };
  }
  const match = raw.match(/^([a-zA-Z]+)?\s*([+-]\s*\d+)?$/);
  if (match && (match[1] || match[2])) {
    const abilityKey = match[1] ? match[1].trim() : "";
    const mod = match[2] ? Number(match[2].replace(/\s+/g, "")) : 0;
    return {
      damageAbility: abilityKey,
      damageModifier: Number.isFinite(mod) ? mod : 0
    };
  }
  const asNum = Number(raw);
  if (Number.isFinite(asNum)) {
    return { damageAbility: "", damageModifier: Math.trunc(asNum) };
  }
  return { damageAbility: "", damageModifier: 0 };
}

/**
 * Matches a weapon's specialty reference (canonical key or custom label) against
 * an actor's list of specialties for an ability.
 * @param {Array<{ key?: string, label?: string, rank?: number }>} specialties
 * @param {string|null|undefined} specialtyRef
 * @param {(key: string) => string} [localizeFn]
 * @returns {object|null}
 */
export function matchCharacterSpecialty(specialties, specialtyRef, localizeFn = (k) => k) {
  if (!specialtyRef || !Array.isArray(specialties) || specialties.length === 0) return null;
  const ref = String(specialtyRef).trim();
  if (!ref) return null;

  // 1. Exact match by key or label
  const exact = specialties.find((s) => s.key === ref || s.label === ref);
  if (exact) return exact;

  // 2. Normalized match against localized canonical label or custom label
  const normRef = normalizeText(ref);
  const localizedRef = localizeFn(`GOT.Specialties.${ref}`);
  const normLocalizedRef =
    localizedRef && localizedRef !== `GOT.Specialties.${ref}` ? normalizeText(localizedRef) : "";

  for (const s of specialties) {
    const normLabel = normalizeText(s.label);
    const normKey = normalizeText(s.key);
    const localizedSpecKey = s.key ? localizeFn(`GOT.Specialties.${s.key}`) : "";
    const normLocalizedSpecKey =
      localizedSpecKey && localizedSpecKey !== `GOT.Specialties.${s.key}`
        ? normalizeText(localizedSpecKey)
        : "";

    if (
      (normLabel && (normLabel === normRef || (normLocalizedRef && normLabel === normLocalizedRef))) ||
      (normKey && normKey === normRef) ||
      (normLocalizedSpecKey && normLocalizedSpecKey === normRef)
    ) {
      return s;
    }
  }

  return null;
}

/**
 * Computes attack roll parameters for a weapon, applying:
 * - Chapter 9 (p. 195) Weapon Training rule: subtract `training` from specialty bonus dice;
 *   any shortfall below 0 becomes dice penalties (-1D per missing B).
 * - Chapter 7 (p. 162) Weapon Quality Tier (Table 7-4):
 *   poor (-1D), common (0), superior (+1), extraordinary (+1, and +1 damage).
 *
 * @param {object} params
 * @param {number} params.pool - Base ability rank + ability modifier.
 * @param {number} [params.specialtyRank=0] - Actor's bonus dice (B) in the weapon's specialty.
 * @param {number} [params.training=0] - Weapon's required training (in B).
 * @param {string} [params.qualityTier="common"] - poor | common | superior | extraordinary
 * @param {number} [params.baseDicePenalty=0] - Actor's existing dice penalties (e.g. wounds).
 * @param {number} [params.baseModifier=0] - Actor's existing test modifiers (e.g. injuries/fatigue).
 */
export function computeWeaponAttackParams({
  pool,
  specialtyRank = 0,
  training = 0,
  qualityTier = "common",
  baseDicePenalty = 0,
  baseModifier = 0
}) {
  const basePool = Math.max(0, Number(pool) || 0);
  const specBonus = Math.max(0, Number(specialtyRank) || 0);
  const reqTraining = Math.max(0, Number(training) || 0);

  const netSpecialty = specBonus - reqTraining;
  const bonusDice = Math.max(0, netSpecialty);
  const trainingDicePenalty = netSpecialty < 0 ? Math.abs(netSpecialty) : 0;

  const tier = WEAPON_TIER_EFFECTS[qualityTier] ?? WEAPON_TIER_EFFECTS.common;
  const tierDicePenalty = tier.dicePenalty;
  const tierModifier = tier.attackModifier;

  const weaponDicePenalty = trainingDicePenalty + tierDicePenalty;
  const dicePenalty = Math.max(0, Number(baseDicePenalty) || 0) + weaponDicePenalty;
  const modifier = (Number(baseModifier) || 0) + tierModifier;

  let testLabel = `${basePool}D`;
  if (bonusDice > 0) testLabel += `+${bonusDice}B`;
  if (weaponDicePenalty > 0) testLabel += `-${weaponDicePenalty}D`;
  if (tierModifier > 0) testLabel += `+${tierModifier}`;
  else if (tierModifier < 0) testLabel += `${tierModifier}`;

  return {
    pool: basePool,
    bonusDice,
    dicePenalty,
    trainingDicePenalty,
    tierDicePenalty,
    weaponDicePenalty,
    modifier,
    tierModifier,
    testLabel
  };
}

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
 * @param {number} [params.dicePenalty=0] - Dice removed from kept dice (e.g. wounds, training).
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
 * Evaluates a weapon's base damage using either structured { damageAbility, damageModifier }
 * or a legacy damageFormula string (e.g. "athletics + 1", "3").
 *
 * @param {string|number|{ damageAbility?: string, damageModifier?: number, damageFormula?: string }} damageInput
 * @param {Record<string, { rank?: number, modifier?: number }>} abilities
 * @param {object} [options]
 * @param {boolean} [options.isTwoHanded=false]
 * @param {boolean} [options.isAdaptable=false]
 * @param {string} [options.qualityTier="common"]
 * @param {number} [options.powerfulBonus=0] - Bonus dice in Strength when weapon has Powerful quality.
 * @returns {number}
 */
export function evaluateWeaponDamage(
  damageInput,
  abilities = {},
  { isTwoHanded = false, isAdaptable = false, qualityTier = "common", powerfulBonus = 0 } = {}
) {
  let abilityKey = "";
  let flatPart = 0;
  let hasDamageSource = false;

  if (damageInput && typeof damageInput === "object") {
    const hasStructured =
      typeof damageInput.damageAbility === "string" &&
      (damageInput.damageAbility.length > 0 || damageInput.damageModifier !== undefined);

    if (hasStructured && (damageInput.damageAbility || Number(damageInput.damageModifier) !== 0 || !damageInput.damageFormula)) {
      abilityKey = damageInput.damageAbility || "";
      flatPart = Number(damageInput.damageModifier ?? 0) || 0;
      hasDamageSource = Boolean(abilityKey) || flatPart !== 0;
    } else if (damageInput.damageFormula) {
      const parsed = parseDamageFormula(damageInput.damageFormula);
      abilityKey = parsed.damageAbility;
      flatPart = parsed.damageModifier;
      hasDamageSource = Boolean(abilityKey) || flatPart !== 0;
    }
  } else {
    const parsed = parseDamageFormula(damageInput);
    abilityKey = parsed.damageAbility;
    flatPart = parsed.damageModifier;
    hasDamageSource = Boolean(abilityKey) || flatPart !== 0;
  }

  if (!hasDamageSource) {
    return 0;
  }

  const abilityRank = abilityKey
    ? Number(abilities[abilityKey]?.rank ?? 0) + Number(abilities[abilityKey]?.modifier ?? 0)
    : 0;
  let total = abilityRank + flatPart;

  if (isAdaptable && isTwoHanded) {
    total += 1;
  }

  const tier = WEAPON_TIER_EFFECTS[qualityTier] ?? WEAPON_TIER_EFFECTS.common;
  total += tier.damageModifier;
  total += Math.max(0, Number(powerfulBonus) || 0);

  return Math.max(1, total);
}
