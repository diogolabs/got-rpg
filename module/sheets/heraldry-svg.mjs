/**
 * Pure SVG Heraldry / Coat of Arms generator inspired by Azgaar's Armoria.
 * Kept free of Foundry globals so it can be unit-tested directly in Node.
 */

export const HERALDRY_OPTIONS = {
  shields: ["heater", "round", "kite", "pavise"],
  divisions: ["plain", "perPale", "perFess", "quarterly", "perBend", "perChevron"],
  ordinaries: ["none", "pale", "fess", "cross", "saltire", "chevron", "bordure"],
  charges: ["none", "wolf", "dragon", "lion", "stag", "kraken", "crown", "sun", "tower", "swords", "star"],
  tinctures: [
    { key: "gules", hex: "#8b1e1e" },
    { key: "azure", hex: "#1f497d" },
    { key: "sable", hex: "#23201e" },
    { key: "vert", hex: "#285e3a" },
    { key: "purpure", hex: "#5b2a66" },
    { key: "or", hex: "#d4a843" },
    { key: "argent", hex: "#f2ede2" },
    { key: "tenne", hex: "#a8521b" }
  ]
};

const SHIELD_PATHS = {
  heater: "M 20,16 L 180,16 L 180,108 C 180,170 100,222 100,222 C 100,222 20,170 20,108 Z",
  round: "M 100,20 A 84,84 0 1,1 99.9,20 Z",
  kite: "M 28,24 Q 100,10 172,24 L 160,112 L 100,226 L 40,112 Z",
  pavise: "M 24,18 L 176,18 L 176,196 Q 100,224 24,196 Z"
};

const CHARGE_PATHS = {
  wolf: "M-32,20 L-26,-6 L-34,-26 L-14,-16 L0,-24 L14,-16 L34,-26 L26,-6 L32,20 L16,32 L0,26 L-16,32 Z M-12,-4 L-5,-4 L-8,3 Z M12,-4 L5,-4 L8,3 Z M-7,16 L0,22 L7,16 Z",
  dragon: "M0,-34 C12,-24 16,-14 8,-4 C24,-18 40,-10 38,10 C32,0 22,2 14,12 C20,22 12,32 0,36 C-12,32 -20,22 -14,12 C-22,2 -32,0 -38,10 C-40,-10 -24,-18 -8,-4 C-16,-14 -12,-24 0,-34 Z",
  lion: "M-20,30 L-16,8 C-26,4 -30,-8 -22,-18 C-26,-26 -16,-34 -6,-28 L0,-36 L6,-28 C16,-34 26,-26 22,-18 C30,-8 26,4 16,8 L20,30 L6,26 L0,34 L-6,26 Z",
  stag: "M-6,32 L-8,6 L-18,-4 L-32,-20 L-22,-16 L-24,-32 L-16,-18 L-6,-14 L0,-22 L6,-14 L16,-18 L24,-32 L22,-16 L32,-20 L18,-4 L8,6 L6,32 Z",
  kraken: "M0,-34 C16,-34 22,-16 14,-2 C24,6 32,20 26,34 C20,24 14,14 8,8 C10,20 8,32 4,36 C2,24 0,14 0,8 C0,14 -2,24 -4,36 C-8,32 -10,20 -8,8 C-14,14 -20,24 -26,34 C-32,20 -24,6 -14,-2 C-22,-16 -16,-34 0,-34 Z",
  crown: "M-34,20 L-38,-14 L-16,4 L0,-24 L16,4 L38,-14 L34,20 Z M-34,24 L34,24 L34,32 L-34,32 Z",
  sun: "M0,-36 L7,-16 L26,-26 L16,-7 L36,0 L16,7 L26,26 L7,16 L0,36 L-7,16 L-26,26 L-16,7 L-36,0 L-16,-7 L-26,-26 L-7,-16 Z",
  tower: "M-24,32 L-20,-12 L-26,-12 L-26,-30 L-16,-30 L-16,-22 L-6,-22 L-6,-30 L6,-30 L6,-22 L16,-22 L16,-30 L26,-30 L26,-12 L20,-12 L24,32 Z M-6,32 L-6,12 C-6,6 6,6 6,12 L6,32 Z",
  swords: "M-32,-32 L-22,-32 L28,18 L34,12 L38,16 L24,30 L20,26 L26,20 L-24,-28 Z M32,-32 L22,-32 L-28,18 L-34,12 L-38,16 L-24,30 L-20,26 L-26,20 L24,-28 Z",
  star: "M0,-36 L10,-12 L36,-10 L16,8 L22,34 L0,20 L-22,34 L-16,8 L-36,-10 L-10,-12 Z"
};

function buildDivisionElements(division, primaryColor, secondaryColor) {
  switch (division) {
    case "perPale":
      return `<rect x="0" y="0" width="100" height="240" fill="${primaryColor}" /><rect x="100" y="0" width="100" height="240" fill="${secondaryColor}" />`;
    case "perFess":
      return `<rect x="0" y="0" width="200" height="114" fill="${primaryColor}" /><rect x="0" y="114" width="200" height="126" fill="${secondaryColor}" />`;
    case "quarterly":
      return [
        `<rect x="0" y="0" width="100" height="114" fill="${primaryColor}" />`,
        `<rect x="100" y="0" width="100" height="114" fill="${secondaryColor}" />`,
        `<rect x="0" y="114" width="100" height="126" fill="${secondaryColor}" />`,
        `<rect x="100" y="114" width="100" height="126" fill="${primaryColor}" />`
      ].join("");
    case "perBend":
      return `<rect x="0" y="0" width="200" height="240" fill="${primaryColor}" /><polygon points="0,0 200,0 200,240" fill="${secondaryColor}" />`;
    case "perChevron":
      return `<rect x="0" y="0" width="200" height="240" fill="${primaryColor}" /><polygon points="0,160 100,82 200,160 200,240 0,240" fill="${secondaryColor}" />`;
    case "plain":
    default:
      return `<rect x="0" y="0" width="200" height="240" fill="${primaryColor}" />`;
  }
}

function buildOrdinaryElements(ordinary, secondaryColor, shieldPath) {
  switch (ordinary) {
    case "pale":
      return `<rect x="78" y="0" width="44" height="240" fill="${secondaryColor}" />`;
    case "fess":
      return `<rect x="0" y="92" width="200" height="44" fill="${secondaryColor}" />`;
    case "cross":
      return `<rect x="80" y="0" width="40" height="240" fill="${secondaryColor}" /><rect x="0" y="94" width="200" height="40" fill="${secondaryColor}" />`;
    case "saltire":
      return `<path d="M-20,-10 L10,-30 L220,210 L190,230 Z M220,-10 L190,-30 L-20,210 L10,230 Z" fill="${secondaryColor}" />`;
    case "chevron":
      return `<polygon points="0,158 100,76 200,158 200,192 100,110 0,192" fill="${secondaryColor}" />`;
    case "bordure":
      return `<path d="${shieldPath}" fill="none" stroke="${secondaryColor}" stroke-width="24" />`;
    case "none":
    default:
      return "";
  }
}

/**
 * Generates a random heraldry configuration.
 * @returns {object}
 */
export function randomHeraldryConfig() {
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const t1 = pick(HERALDRY_OPTIONS.tinctures).hex;
  const remaining = HERALDRY_OPTIONS.tinctures.filter((t) => t.hex !== t1);
  const t2 = pick(remaining).hex;
  const chargePool = HERALDRY_OPTIONS.tinctures.filter((t) => t.hex !== t1);
  const t3 = pick(chargePool).hex;
  const nonEmptyCharges = HERALDRY_OPTIONS.charges.filter((c) => c !== "none");

  return {
    shield: pick(HERALDRY_OPTIONS.shields),
    division: pick(HERALDRY_OPTIONS.divisions),
    ordinary: pick(HERALDRY_OPTIONS.ordinaries),
    charge: pick(nonEmptyCharges),
    primaryColor: t1,
    secondaryColor: t2,
    chargeColor: t3
  };
}

/**
 * Builds a self-contained SVG Coat of Arms string.
 * @param {object} [config]
 * @returns {string}
 */
export function buildCoatOfArmsSvg(config = {}) {
  const shield = SHIELD_PATHS[config.shield] ? config.shield : "heater";
  const division = config.division ?? "plain";
  const ordinary = config.ordinary ?? "none";
  const charge = config.charge ?? "wolf";
  const primaryColor = config.primaryColor ?? "#8b1e1e";
  const secondaryColor = config.secondaryColor ?? "#d4a843";
  const chargeColor = config.chargeColor ?? "#f2ede2";

  const shieldPath = SHIELD_PATHS[shield];
  const divisionMarkup = buildDivisionElements(division, primaryColor, secondaryColor);
  const ordinaryMarkup = buildOrdinaryElements(ordinary, secondaryColor, shieldPath);
  const chargePath = CHARGE_PATHS[charge];
  const chargeY = shield === "round" ? 104 : 112;
  const chargeMarkup = chargePath
    ? `<g transform="translate(100, ${chargeY}) scale(1.15)"><path d="${chargePath}" fill="${chargeColor}" stroke="#1b140e" stroke-width="2.2" stroke-linejoin="round" /></g>`
    : "";

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" width="200" height="240">`,
    `<defs>`,
    `<clipPath id="got-shield-clip"><path d="${shieldPath}" /></clipPath>`,
    `<linearGradient id="got-sheen" x1="0%" y1="0%" x2="100%" y2="100%">`,
    `<stop offset="0%" stop-color="#ffffff" stop-opacity="0.22" />`,
    `<stop offset="55%" stop-color="#ffffff" stop-opacity="0.0" />`,
    `<stop offset="100%" stop-color="#000000" stop-opacity="0.18" />`,
    `</linearGradient>`,
    `</defs>`,
    `<g clip-path="url(#got-shield-clip)">`,
    divisionMarkup,
    ordinaryMarkup,
    chargeMarkup,
    `<rect x="0" y="0" width="200" height="240" fill="url(#got-sheen)" />`,
    `</g>`,
    `<path d="${shieldPath}" fill="none" stroke="#b89246" stroke-width="5" />`,
    `<path d="${shieldPath}" fill="none" stroke="#3b2c1a" stroke-width="1.5" />`,
    `</svg>`
  ].join("");
}
