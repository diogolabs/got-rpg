import {
  DEFAULT_SHIELD_BOX,
  divisions,
  lines,
  ordinaries,
  patterns,
  shields
} from "./data-model.mjs";
import {
  DEFAULT_BORDER,
  DEFAULT_BORDER_WIDTH,
  DEFAULT_COLORS,
  DEFAULT_DIAPER,
  DEFAULT_GRADIENT,
  DEFAULT_SHIELD,
  DEFAULT_ZOOM,
  DIAPER_DEFS,
  GRADIENT_DEFS
} from "./constants.mjs";
import { capitalize, escapeXml, round } from "./utils.mjs";

const CHARGE_CACHE = new Map();
const DEFAULT_CHARGE_BASE_URL = "systems/got-rpg/assets/heraldry/charges";

/**
 * Extracts the <g> element markup from a raw Armoria charge SVG file.
 * @param {string} svgText
 * @param {string} chargeId
 * @returns {string}
 */
export function extractChargeGroup(svgText, chargeId) {
  if (!svgText) return "";
  if (typeof DOMParser !== "undefined") {
    const doc = new DOMParser().parseFromString(svgText, "image/svg+xml");
    const g = doc.querySelector("g");
    if (g) {
      if (!g.getAttribute("id")) g.setAttribute("id", chargeId);
      return g.outerHTML;
    }
  }
  const match = svgText.match(/<g\b[\s\S]*<\/g>/i);
  if (!match) return "";
  let markup = match[0];
  if (!/^<g\b[^>]*\bid=/i.test(markup)) {
    markup = markup.replace(/^<g\b/i, `<g id="${escapeXml(chargeId)}"`);
  }
  return markup;
}

/**
 * Loads a single Armoria charge SVG <g> definition (cached in memory).
 * Supports both browser fetch() and Node fs fallback for automated tests.
 * @param {string} chargeId
 * @param {{ baseUrl?: string, chargeLoader?: (id: string) => Promise<string> }} [options]
 * @returns {Promise<string>}
 */
export async function loadChargeMarkup(chargeId, options = {}) {
  if (!chargeId) return "";
  if (CHARGE_CACHE.has(chargeId)) return CHARGE_CACHE.get(chargeId);

  if (chargeId.startsWith("inescutcheon")) {
    const shieldName =
      chargeId.length > 12
        ? chargeId.slice(12, 13).toLowerCase() + chargeId.slice(13)
        : DEFAULT_SHIELD;
    const shieldPath = shields.data[shieldName]?.path ?? shields.data[DEFAULT_SHIELD].path;
    const markup = `<g id="${escapeXml(chargeId)}"><path transform="translate(67 67) scale(.33)" d="${shieldPath}"/></g>`;
    CHARGE_CACHE.set(chargeId, markup);
    return markup;
  }

  let rawSvg = "";
  if (typeof options.chargeLoader === "function") {
    rawSvg = await options.chargeLoader(chargeId);
  } else if (typeof fetch === "function" && typeof window !== "undefined") {
    const baseUrl = options.baseUrl ?? DEFAULT_CHARGE_BASE_URL;
    const res = await fetch(`${baseUrl}/${encodeURIComponent(chargeId)}.svg`);
    if (res.ok) rawSvg = await res.text();
  } else if (typeof process !== "undefined" && process.versions?.node) {
    try {
      const [{ readFileSync }, { fileURLToPath }, { resolve, dirname }] = await Promise.all([
        import("node:fs"),
        import("node:url"),
        import("node:path")
      ]);
      const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
      const filePath = resolve(rootDir, "assets/heraldry/charges", `${chargeId}.svg`);
      rawSvg = readFileSync(filePath, "utf8");
    } catch {
      rawSvg = "";
    }
  }

  const groupMarkup = extractChargeGroup(rawSvg, chargeId);
  if (groupMarkup) CHARGE_CACHE.set(chargeId, groupMarkup);
  return groupMarkup;
}

export function getCachedChargeMarkup(chargeId) {
  return CHARGE_CACHE.get(chargeId) ?? "";
}

export function getTemplate(obj, line) {
  if (!obj) return "";
  if (!line || line === "straight" || !obj.templateLined) return obj.template || "";
  const linePath = lines.data[line];
  return linePath ? obj.templateLined(linePath) : obj.template || "";
}

export function patternId(tincture) {
  return `got_pat_${String(tincture).replace(/[^a-zA-Z0-9_-]/g, "_")}`;
}

export function parseSemyCharge(tincture) {
  if (!tincture || !/^semy_of_/.test(tincture)) return false;
  return tincture.match(/^semy_of_(.*?)-/)?.[1] || false;
}

export function getSizeMod(size) {
  if (size === "small") return 0.8;
  if (size === "smaller") return 0.5;
  if (size === "smallest") return 0.25;
  if (size === "big") return 1.6;
  if (size === "bigger") return 2;
  return 1;
}

export function resolveChargeId(charge, shieldName) {
  if (charge === "inescutcheon") return `inescutcheon${capitalize(shieldName)}`;
  return charge;
}

export function computeGroupTransform(item) {
  let { x = 0, y = 0, angle = 0, size = 1, stretch = 0, p } = item;
  if (p) {
    size = 1;
    stretch = 0;
  }

  let sx = Number(size) || 1;
  let sy = Number(size) || 1;
  const st = Number(stretch) || 0;
  if (st < 0) sx = round(sx * (1 - st));
  else if (st > 0) sy = round(sy * (1 + st));
  const tx = round((Number(x) || 0) - 100 * (sx - 1));
  const ty = round((Number(y) || 0) - 100 * (sy - 1));
  const ang = Number(angle) || 0;

  let tr = "";
  if (tx || ty) tr += `translate(${tx} ${ty})`;
  if (ang) tr += ` rotate(${ang} ${round(sx * 100)} ${round(sy * 100)})`;
  if (sx !== 1 || sy !== 1) tr += sx === sy ? ` scale(${sx})` : ` scale(${sx} ${sy})`;
  return tr.trim();
}

export function computeChargeElementTransform(charge, posKey, shieldName) {
  const shieldData = shields.data[shieldName] ?? shields.data[DEFAULT_SHIELD];
  const shieldPositions = shieldData.positions || shields.data.spanish.positions || {};
  const coords = shieldPositions[posKey];
  if (!coords) return "";

  const sizeModifier = shieldData.size || 1;
  const size = round((Number(charge.size) || 1) * sizeModifier);
  const stretch = Number(charge.stretch) || 0;
  let sx = charge.sinister ? -size : size;
  let sy = charge.reversed ? -size : size;
  if (stretch < 0) sx = round(sx * (1 - stretch));
  else if (stretch > 0) sy = round(sy * (1 + stretch));

  const x = round(coords[0] - 100 * (sx - 1));
  const y = round(coords[1] - 100 * (sy - 1));

  let tr = "";
  if (x || y) tr += `translate(${x} ${y})`;
  if (sx !== 1 || sy !== 1) tr += sx === sy ? ` scale(${sx})` : ` scale(${sx} ${sy})`;
  return tr.trim();
}

export function getViewBox(shieldName, zoom = DEFAULT_ZOOM) {
  const box = shields.data[shieldName]?.box || DEFAULT_SHIELD_BOX;
  const [x0, y0, w0, h0] = box.split(" ").map(Number);
  const z = Math.max(0.2, Number(zoom) || DEFAULT_ZOOM);
  const w = Math.round((w0 * DEFAULT_ZOOM) / z);
  const h = Math.round((h0 * DEFAULT_ZOOM) / z);
  const x = x0 - w / 2 + 100;
  const y = y0 - h / 2 + 100;
  return `${x} ${y} ${w} ${h}`;
}

export function collectDependencies(coa) {
  const shieldName = shields.data[coa.shield] ? coa.shield : DEFAULT_SHIELD;
  const tinctures = [
    coa.t1,
    coa.division?.t,
    ...(coa.ordinaries || []).flatMap((o) => [o.t, o.t2]),
    ...(coa.charges || []).flatMap((c) => [c.t, c.t2, c.t3])
  ];

  const patternSet = new Set();
  for (const t of tinctures) {
    if (typeof t === "string" && t.includes("-")) patternSet.add(t);
  }

  const chargeSet = new Set();
  for (const c of coa.charges || []) {
    if (c?.charge) chargeSet.add(resolveChargeId(c.charge, shieldName));
  }
  for (const pat of patternSet) {
    const semyCharge = parseSemyCharge(pat);
    if (semyCharge) chargeSet.add(resolveChargeId(semyCharge, shieldName));
  }

  return { patterns: patternSet, charges: chargeSet };
}

function resolveColor(tincture, palette) {
  if (!tincture) return "#000000";
  if (Object.hasOwn(palette, tincture)) return palette[tincture];
  if (/^#[\da-f]{3,8}$/i.test(tincture)) return tincture;
  if (tincture.includes("-")) return `url(#${patternId(tincture)})`;
  return "#000000";
}

function resolveSolidColor(tincture, palette) {
  if (!tincture) return "#000000";
  if (Object.hasOwn(palette, tincture)) return palette[tincture];
  if (/^#[\da-f]{3,8}$/i.test(tincture)) return tincture;
  return "#000000";
}

function renderOrdinaryMarkup(ordinary, shieldPath, fill, fill2) {
  const ordKey = ordinary.ordinary;
  if (!ordKey || (!ordinaries.data[ordKey] && ordKey !== "bordure" && ordKey !== "orle")) return "";

  const stroke = ordinary.stroke || "none";
  let strokeWidth = Number(ordinary.strokeWidth) || 1;
  let innerTransform = "";
  if (ordKey === "bordure") {
    strokeWidth = 33.3;
  } else if (ordKey === "orle") {
    strokeWidth = 10;
    innerTransform = ` transform="translate(15 15) scale(.85)"`;
  }

  const groupTr = computeGroupTransform(ordinary);
  const trAttr = groupTr ? ` transform="${escapeXml(groupTr)}"` : "";

  let inner = "";
  if (ordKey === "bordure" || ordKey === "orle") {
    inner = `<path d="${shieldPath}" fill="none" stroke="${escapeXml(fill)}"${innerTransform}/>`;
  } else {
    inner = getTemplate(ordinaries.data[ordKey], ordinary.line);
  }

  return `<g class="ordinary"${trAttr} fill="${escapeXml(fill)}" stroke="${escapeXml(stroke)}" stroke-width="${strokeWidth}">${inner}</g>`;
}

function renderChargeMarkup(charge, shieldName, t, t2, t3, hideBackground = false) {
  if (!charge?.charge) return "";
  const chargeId = resolveChargeId(charge.charge, shieldName);
  const shieldData = shields.data[shieldName] ?? shields.data[DEFAULT_SHIELD];
  const shieldPositions = shieldData.positions || shields.data.spanish.positions || {};
  const validPositions = [...new Set(String(charge.p || "e"))].filter((p) => shieldPositions[p]);
  if (!validPositions.length) validPositions.push("e");

  const groupTr = computeGroupTransform(charge);
  const trAttr = groupTr ? ` transform="${escapeXml(groupTr)}"` : "";
  const stroke = charge.stroke || "#000000";
  const sec = t2 || t;
  const ter = t3 || t;
  const bg = hideBackground ? "none" : "block";

  const uses = validPositions
    .map((pos) => {
      const elTr = computeChargeElementTransform(charge, pos, shieldName);
      const elTrAttr = elTr ? ` transform="${escapeXml(elTr)}"` : "";
      return `<use href="#${escapeXml(chargeId)}"${elTrAttr}/>`;
    })
    .join("");

  return `<g class="charge" fill="${escapeXml(t)}"${trAttr} stroke="${escapeXml(stroke)}" style="--secondary: ${escapeXml(sec)}; --tertiary: ${escapeXml(ter)}; --stroke: ${escapeXml(stroke)}; --background: ${bg}">${uses}</g>`;
}

function getDiaperType(coaDiaper, coa) {
  if (!coaDiaper || coaDiaper === "no" || !DIAPER_DEFS[coaDiaper]) return null;
  const f = !String(coa.t1 || "").includes("-");
  const d = !String(coa.division?.t || "").includes("-");
  if (f && d) return "overall";
  if (f) return "field";
  if (d) return "division";
  return null;
}

/**
 * Builds a complete, self-contained Armoria SVG string using provided charge markup map.
 * @param {object} coa
 * @param {Map<string, string>} chargeMarkupMap
 * @param {object} [options]
 * @returns {string}
 */
export function buildArmoriaSvg(coa, chargeMarkupMap, options = {}) {
  const palette = { ...DEFAULT_COLORS, ...(options.colors || {}) };
  const shieldName = shields.data[coa.shield] ? coa.shield : DEFAULT_SHIELD;
  const shieldPath = shields.data[shieldName].path;
  const viewBox = getViewBox(shieldName, coa.zoom ?? DEFAULT_ZOOM);
  const uid = String(coa.seed ?? "got").replace(/[^a-zA-Z0-9_-]/g, "");
  const gradientKey = coa.gradient ?? options.gradient ?? DEFAULT_GRADIENT;
  const diaperKey = coa.diaper ?? options.diaper ?? DEFAULT_DIAPER;
  const border = coa.border ?? options.border ?? DEFAULT_BORDER;
  const borderWidth = coa.borderWidth ?? options.borderWidth ?? DEFAULT_BORDER_WIDTH;
  const width = options.width ?? 200;
  const height = options.height ?? 200;

  const division = coa.division && coa.division.division && coa.division.division !== "no" ? coa.division : null;
  const ordinariesList = Array.isArray(coa.ordinaries) ? coa.ordinaries : [];
  const chargesList = Array.isArray(coa.charges) ? coa.charges : [];
  const ordinariesRegular = ordinariesList.filter((o) => !o.above);
  const ordinariesAbove = ordinariesList.filter((o) => o.above);

  const clr = (t) => resolveColor(t, palette);
  const deps = collectDependencies({ ...coa, shield: shieldName });

  // Build <defs>
  const shieldClip = `<clipPath id="got_shield_${uid}"><path d="${shieldPath}"/></clipPath>`;
  const divisionClip = division
    ? `<clipPath id="got_division_${uid}">${getTemplate(divisions.data[division.division], division.line)}</clipPath>`
    : "";

  const chargesDefs = [...deps.charges]
    .map((id) => chargeMarkupMap.get(id) ?? CHARGE_CACHE.get(id) ?? "")
    .join("");

  const patternsDefs = [...deps.patterns]
    .map((patStr) => {
      const [patternName, t1, t2, size] = patStr.split("-");
      const semyCharge = parseSemyCharge(patStr);
      const id = patternId(patStr);
      const c1 = resolveSolidColor(t1, palette);
      const c2 = resolveSolidColor(t2, palette);
      const sizeMod = getSizeMod(size);
      if (semyCharge) {
        return patterns.semy(id, c1, c2, sizeMod, resolveChargeId(semyCharge, shieldName));
      }
      const fn = patterns[patternName];
      return fn ? fn(id, c1, c2, sizeMod) : "";
    })
    .join("");

  const gradDef = GRADIENT_DEFS[gradientKey] || "";
  const diaperDef = DIAPER_DEFS[diaperKey] || "";
  const diaperType = getDiaperType(diaperKey, coa);
  const overFill = gradientKey && gradientKey !== "no" && gradDef ? `url(#got_grad_${gradientKey})` : "none";

  const styleDef = `<style>.secondary{fill:var(--secondary)}.tertiary{fill:var(--tertiary)}.pseudostroke{fill:var(--stroke)}.background{display:var(--background)}</style>`;

  const parts = [];

  // Outside charges below/around
  for (const ch of chargesList) {
    if (ch.outside === "below" || ch.outside === "around") {
      parts.push(renderChargeMarkup(ch, shieldName, clr(ch.t), clr(ch.t2), clr(ch.t3), false));
    }
  }
  for (const ch of chargesList) {
    if (ch.outside === "below" && ch.layered) {
      parts.push(renderChargeMarkup(ch, shieldName, clr(ch.t), clr(ch.t2), clr(ch.t3), true));
    }
  }

  // Clipped shield body
  parts.push(`<g clip-path="url(#got_shield_${uid})">`);
  parts.push(`<rect class="field" x="0" y="0" width="200" height="200" fill="${escapeXml(clr(coa.t1 || "argent"))}"/>`);

  if (division) {
    // Field-only / counterchanged in field
    for (const ord of ordinariesRegular) {
      if (ord.divided === "field") parts.push(renderOrdinaryMarkup(ord, shieldPath, clr(ord.t), clr(ord.t2)));
      else if (ord.divided === "counter") parts.push(renderOrdinaryMarkup(ord, shieldPath, clr(division.t)));
    }
    if (diaperType === "field") {
      parts.push(`<rect class="diaper" x="0" y="0" width="200" height="200" fill="url(#got_diaper_${diaperKey})"/>`);
    }
    for (const ch of chargesList) {
      if (ch.divided === "field") parts.push(renderChargeMarkup(ch, shieldName, clr(ch.t), clr(ch.t2), clr(ch.t3), false));
      else if (ch.divided === "counter") parts.push(renderChargeMarkup(ch, shieldName, clr(division.t), undefined, undefined, false));
    }
    for (const ch of chargesList) {
      if (ch.divided === "field" && ch.layered) parts.push(renderChargeMarkup(ch, shieldName, clr(ch.t), clr(ch.t2), clr(ch.t3), true));
      else if (ch.divided === "counter" && ch.layered) parts.push(renderChargeMarkup(ch, shieldName, clr(division.t), undefined, undefined, true));
    }
    for (const ord of ordinariesAbove) {
      if (ord.divided === "field") parts.push(renderOrdinaryMarkup(ord, shieldPath, clr(ord.t), clr(ord.t2)));
      else if (ord.divided === "counter") parts.push(renderOrdinaryMarkup(ord, shieldPath, clr(division.t)));
    }

    // Division part
    parts.push(`<g class="division" clip-path="url(#got_division_${uid})">`);
    parts.push(`<rect x="0" y="0" width="200" height="200" fill="${escapeXml(clr(division.t))}"/>`);
    for (const ord of ordinariesRegular) {
      if (ord.divided === "division") parts.push(renderOrdinaryMarkup(ord, shieldPath, clr(ord.t), clr(ord.t2)));
      else if (ord.divided === "counter") parts.push(renderOrdinaryMarkup(ord, shieldPath, clr(coa.t1)));
    }
    if (diaperType === "division") {
      parts.push(`<rect class="diaper" x="0" y="0" width="200" height="200" fill="url(#got_diaper_${diaperKey})"/>`);
    }
    for (const ch of chargesList) {
      if (ch.divided === "division") parts.push(renderChargeMarkup(ch, shieldName, clr(ch.t), clr(ch.t2), clr(ch.t3), false));
      else if (ch.divided === "counter") parts.push(renderChargeMarkup(ch, shieldName, clr(coa.t1), undefined, undefined, false));
    }
    for (const ch of chargesList) {
      if (ch.divided === "division" && ch.layered) parts.push(renderChargeMarkup(ch, shieldName, clr(ch.t), clr(ch.t2), clr(ch.t3), true));
      else if (ch.divided === "counter" && ch.layered) parts.push(renderChargeMarkup(ch, shieldName, clr(coa.t1), undefined, undefined, true));
    }
    for (const ord of ordinariesAbove) {
      if (ord.divided === "division") parts.push(renderOrdinaryMarkup(ord, shieldPath, clr(ord.t), clr(ord.t2)));
      else if (ord.divided === "counter") parts.push(renderOrdinaryMarkup(ord, shieldPath, clr(coa.t1)));
    }
    parts.push(`</g>`);
  }

  // Overall (undivided)
  for (const ord of ordinariesRegular) {
    if (!ord.divided || !division) parts.push(renderOrdinaryMarkup(ord, shieldPath, clr(ord.t), clr(ord.t2)));
  }
  if (diaperType === "overall") {
    parts.push(`<rect class="diaper" x="0" y="0" width="200" height="200" fill="url(#got_diaper_${diaperKey})"/>`);
  }
  for (const ch of chargesList) {
    if (!ch.outside && (!ch.divided || !division)) {
      parts.push(renderChargeMarkup(ch, shieldName, clr(ch.t), clr(ch.t2), clr(ch.t3), false));
    }
  }
  for (const ch of chargesList) {
    if (!ch.outside && (!ch.divided || !division) && ch.layered) {
      parts.push(renderChargeMarkup(ch, shieldName, clr(ch.t), clr(ch.t2), clr(ch.t3), true));
    }
  }
  for (const ord of ordinariesAbove) {
    if (!ord.divided || !division) parts.push(renderOrdinaryMarkup(ord, shieldPath, clr(ord.t), clr(ord.t2)));
  }
  parts.push(`</g>`);

  // Gradient / Lighting & Shield Border
  parts.push(
    `<path class="grad" d="${shieldPath}" fill="${escapeXml(overFill)}" stroke="${escapeXml(border)}" stroke-width="${Number(borderWidth) || 0}"/>`
  );

  // Outside charges above
  for (const ch of chargesList) {
    if (ch.outside === "above") {
      parts.push(renderChargeMarkup(ch, shieldName, clr(ch.t), clr(ch.t2), clr(ch.t3), false));
    }
  }
  for (const ch of chargesList) {
    if ((ch.outside === "above" && ch.layered) || ch.outside === "around") {
      parts.push(renderChargeMarkup(ch, shieldName, clr(ch.t), clr(ch.t2), clr(ch.t3), true));
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${viewBox}"><defs>${shieldClip}${divisionClip}${chargesDefs}${patternsDefs}${gradDef}${diaperDef}${styleDef}</defs>${parts.join("")}</svg>`;
}

/**
 * Async entry point: fetches all referenced charge SVGs and returns a complete, self-contained SVG string.
 * @param {object} coa
 * @param {object} [options]
 * @returns {Promise<string>}
 */
export async function renderCoatOfArmsSvg(coa, options = {}) {
  const shieldName = shields.data[coa?.shield] ? coa.shield : DEFAULT_SHIELD;
  const normalized = { shield: shieldName, t1: "argent", ...(coa || {}) };
  const deps = collectDependencies(normalized);
  const map = new Map();
  await Promise.all(
    [...deps.charges].map(async (id) => {
      const markup = await loadChargeMarkup(id, options);
      if (markup) map.set(id, markup);
    })
  );
  return buildArmoriaSvg(normalized, map, options);
}
