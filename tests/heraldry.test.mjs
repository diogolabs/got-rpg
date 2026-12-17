import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { generate } from "../module/heraldry/generator.mjs";
import { renderCoatOfArmsSvg } from "../module/heraldry/renderer.mjs";
import { parseStorageTarget, slugifyFilename } from "../module/heraldry/storage.mjs";
import { normalizeLegacyOrArmoriaConfig, parseArmoriaImport } from "../module/sheets/heraldry-svg.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("assets/heraldry/charges contains the Armoria SVG charge library", () => {
  const files = readdirSync(resolve(ROOT, "assets/heraldry/charges")).filter((f) => f.endsWith(".svg"));
  assert.ok(files.length >= 350, `Expected >= 350 Armoria charge SVGs, got ${files.length}`);
  assert.ok(files.includes("wolfRampant.svg"));
  assert.ok(files.includes("dragonPassant.svg"));
  assert.ok(files.includes("stagPassant.svg"));
});

test("renderCoatOfArmsSvg composes self-contained Armoria SVG with divisions, patterns, ordinaries, and charges", async () => {
  const coa = {
    seed: "stark-test",
    shield: "heater",
    t1: "chequy-argent-sable-small",
    division: { division: "perPale", t: "gules", line: "wavy" },
    ordinaries: [{ ordinary: "bordure", t: "or" }],
    charges: [
      { charge: "wolfRampant", t: "argent", t2: "gules", t3: "or", p: "e", size: 1.4, stroke: "#000000" }
    ],
    gradient: "backlight",
    diaper: "sulzbach",
    border: "#333333",
    borderWidth: 1.5
  };

  const svg = await renderCoatOfArmsSvg(coa, { width: 512, height: 512 });
  assert.match(svg, /^<svg[^>]*width="512" height="512"/);
  assert.match(svg, /id="got_shield_stark-test"/);
  assert.match(svg, /id="got_division_stark-test"/);
  assert.match(svg, /id="wolfRampant"/);
  assert.match(svg, /<use href="#wolfRampant"/);
  assert.match(svg, /id="got_grad_backlight"/);
  assert.match(svg, /id="got_diaper_sulzbach"/);
  assert.match(svg, /<pattern id="got_pat_chequy/);
});

test("Armoria procedural generator produces renderable coats of arms across multiple seeds", async () => {
  for (const seed of [101, 202, 303, 404, 505]) {
    const coa = generate(seed);
    assert.ok(coa.t1, "Generated COA must have a field tincture");
    const svg = await renderCoatOfArmsSvg(coa);
    assert.match(svg, /^<svg[\s\S]*<\/svg>$/);
  }
});

test("normalizeLegacyOrArmoriaConfig preserves Armoria JSON and migrates legacy configs", () => {
  const armoriaJson = JSON.stringify({
    seed: 42,
    shield: "spanish",
    t1: "gules",
    charges: [{ charge: "lionRampant", t: "or", p: "e", size: 1.5 }]
  });
  const parsed = normalizeLegacyOrArmoriaConfig(armoriaJson);
  assert.equal(parsed.shield, "spanish");
  assert.equal(parsed.t1, "gules");
  assert.equal(parsed.charges[0].charge, "lionRampant");

  const legacy = normalizeLegacyOrArmoriaConfig({
    shield: "heater",
    division: "perPale",
    ordinary: "fess",
    charge: "wolf",
    primaryColor: "#b63a3a",
    secondaryColor: "#ffe066",
    chargeColor: "#fafafa"
  });
  assert.equal(legacy.shield, "heater");
  assert.equal(legacy.division.division, "perPale");
  assert.equal(legacy.ordinaries[0].ordinary, "fess");
  assert.equal(legacy.charges[0].charge, "wolfRampant");
});

test("storage helpers sanitize house filenames and parse Foundry storage targets", () => {
  assert.equal(slugifyFilename("Casa Targaryen de Pedra do Dragão"), "casa-targaryen-de-pedra-do-dragao");
  assert.deepEqual(parseStorageTarget("worlds/westeros/got-heraldry"), {
    source: "data",
    bucket: null,
    target: "worlds/westeros/got-heraldry"
  });
  assert.deepEqual(parseStorageTarget("[s3:my-bucket] assets/heraldry/"), {
    source: "s3",
    bucket: "my-bucket",
    target: "assets/heraldry"
  });
});

test("parseArmoriaImport accepts Armoria JSON object, Armoria JSON array file, and share URLs", () => {
  const sample = {
    t1: "sable",
    shield: "heater",
    charges: [{ charge: "dragonPassant", t: "gules", p: "e", size: 1.5 }]
  };

  const fromObj = parseArmoriaImport(JSON.stringify(sample));
  assert.equal(fromObj.t1, "sable");
  assert.equal(fromObj.charges[0].charge, "dragonPassant");

  const fromArray = parseArmoriaImport(JSON.stringify([sample]));
  assert.equal(fromArray.t1, "sable");
  assert.equal(fromArray.charges[0].charge, "dragonPassant");

  const shareUrl = `https://armoria.azgaarsfmg.com/?size=500&coa=${encodeURIComponent(JSON.stringify(sample))}`;
  const fromUrl = parseArmoriaImport(shareUrl);
  assert.equal(fromUrl.t1, "sable");
  assert.equal(fromUrl.charges[0].charge, "dragonPassant");

  assert.throws(() => parseArmoriaImport("not-valid-json"));
});
