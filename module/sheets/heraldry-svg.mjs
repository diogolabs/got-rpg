import { DEFAULT_COLORS, DEFAULT_SHIELD } from "../heraldry/constants.mjs";
import { charges, divisions, ordinaries, shields } from "../heraldry/data-model.mjs";
import { generate } from "../heraldry/generator.mjs";
import { buildArmoriaSvg, renderCoatOfArmsSvg } from "../heraldry/renderer.mjs";

export const HERALDRY_OPTIONS = {
  shields: Object.keys(shields.data),
  divisions: ["no", ...Object.keys(divisions.variants)],
  ordinaries: Object.keys(ordinaries.data),
  charges: Object.keys(charges.data),
  tinctures: Object.entries(DEFAULT_COLORS).map(([key, hex]) => ({ key, hex }))
};

/**
 * Generates a random Armoria COA configuration.
 * @param {number|string} [seed]
 * @returns {object}
 */
export function randomHeraldryConfig(seed) {
  const coa = generate(seed);
  coa.shield = coa.shield || DEFAULT_SHIELD;
  coa.gradient = coa.gradient || "backlight";
  coa.diaper = coa.diaper || "no";
  coa.border = coa.border || "#333333";
  coa.borderWidth = coa.borderWidth ?? 1;
  return coa;
}

/**
 * Synchronous SVG builder (used for instant previews with cached charges and unit tests).
 * Note: For full async charge SVG loading, use `renderCoatOfArmsSvg(coa)`.
 * @param {object} config
 * @returns {string}
 */
export function buildCoatOfArmsSvg(config = {}) {
  const coa = normalizeLegacyOrArmoriaConfig(config);
  return buildArmoriaSvg(coa, new Map());
}

/**
 * Async SVG builder that loads all Armoria SVG charges before composing.
 */
export { renderCoatOfArmsSvg };

/**
 * Normalizes either a full Armoria COA object or a legacy v0.1.3-v0.1.9 heraldry config.
 * @param {object|string|null} input
 * @returns {object}
 */
export function normalizeLegacyOrArmoriaConfig(input) {
  let obj = input;
  if (typeof obj === "string") {
    try {
      obj = JSON.parse(obj);
    } catch {
      obj = null;
    }
  }
  if (!obj || typeof obj !== "object") {
    return randomHeraldryConfig();
  }

  // Already an Armoria COA object
  if ("t1" in obj) {
    return {
      shield: shields.data[obj.shield] ? obj.shield : DEFAULT_SHIELD,
      gradient: obj.gradient ?? "backlight",
      diaper: obj.diaper ?? "no",
      border: obj.border ?? "#333333",
      borderWidth: obj.borderWidth ?? 1,
      zoom: obj.zoom ?? 1,
      ...obj,
      ordinaries: Array.isArray(obj.ordinaries) ? structuredClone(obj.ordinaries) : [],
      charges: Array.isArray(obj.charges) ? structuredClone(obj.charges) : []
    };
  }

  // Legacy config migration (v0.1.3 - v0.1.9)
  const shieldMap = { heater: "heater", kite: "kite", round: "round", lozenge: "diamond" };
  const divMap = {
    plain: null,
    perPale: "perPale",
    perFess: "perFess",
    quarterly: "perCross",
    perBend: "perBend",
    perChevron: "perChevron"
  };
  const chargeMap = {
    wolf: "wolfRampant",
    dragon: "dragonPassant",
    stag: "stagPassant",
    lion: "lionRampant",
    kraken: "octopus",
    rose: "rose",
    sun: "sun",
    tower: "tower",
    sword: "sword",
    crown: "crown",
    falcon: "falcon",
    trout: "salmon"
  };

  const coa = {
    seed: Math.floor(Math.random() * 1e9),
    shield: shieldMap[obj.shield] ?? DEFAULT_SHIELD,
    t1: obj.primaryColor || "gules",
    gradient: "backlight",
    diaper: "no",
    border: "#333333",
    borderWidth: 1,
    zoom: 1,
    ordinaries: [],
    charges: []
  };

  const mappedDiv = divMap[obj.division];
  if (mappedDiv) {
    coa.division = { division: mappedDiv, t: obj.secondaryColor || "or", line: "straight" };
  }
  if (obj.ordinary && obj.ordinary !== "none" && ordinaries.data[obj.ordinary]) {
    coa.ordinaries.push({ ordinary: obj.ordinary, t: obj.secondaryColor || "or", line: "straight" });
  }
  const mappedCharge = chargeMap[obj.charge];
  if (mappedCharge) {
    coa.charges.push({
      charge: mappedCharge,
      t: obj.chargeColor || "argent",
      t2: obj.chargeColor || "argent",
      t3: obj.chargeColor || "argent",
      p: "e",
      size: 1.5
    });
  }
  return coa;
}

/**
 * Parses an Armoria export from a JSON object string, an Armoria JSON array file (`[{...}]`),
 * or a shared Armoria URL containing a `?coa=` query parameter.
 * @param {string} rawInput
 * @returns {object}
 */
export function parseArmoriaImport(rawInput) {
  const trimmed = String(rawInput ?? "").trim();
  if (!trimmed) throw new Error("Empty Armoria import");

  let jsonText = trimmed;

  // Support Armoria share URLs like https://armoria.azgaarsfmg.com/?coa=%7B...%7D
  if (/^https?:\/\//i.test(trimmed) || trimmed.includes("coa=")) {
    try {
      const url = new URL(trimmed.startsWith("http") ? trimmed : `https://armoria.local/?${trimmed.replace(/^\?/, "")}`);
      const coaParam = url.searchParams.get("coa");
      if (coaParam) jsonText = coaParam;
    } catch {
      // Fall through to JSON.parse attempt
    }
  }

  let parsed = JSON.parse(jsonText);
  if (Array.isArray(parsed)) {
    parsed = parsed.find((entry) => entry && typeof entry === "object");
  }
  if (!parsed || typeof parsed !== "object" || (!("t1" in parsed) && !("primaryColor" in parsed))) {
    throw new Error("Invalid Armoria COA payload");
  }

  return normalizeLegacyOrArmoriaConfig(parsed);
}
