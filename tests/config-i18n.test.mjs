import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { GOT_CONFIG } from "../module/config.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function readJson(relPath) {
  return JSON.parse(readFileSync(resolve(ROOT, relPath), "utf8"));
}

function collectLeafKeys(obj, prefix = "") {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...collectLeafKeys(v, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

function resolveKey(obj, dotPath) {
  return dotPath.split(".").reduce((acc, part) => (acc && part in acc ? acc[part] : undefined), obj);
}

test("system.json targets Foundry v14 and declares expected documentTypes", () => {
  const manifest = readJson("system.json");
  assert.equal(manifest.id, "got-rpg");
  assert.equal(manifest.compatibility.minimum, "14");
  assert.equal(manifest.compatibility.verified, "14");
  assert.deepEqual(Object.keys(manifest.documentTypes.Actor).sort(), ["character", "house", "mount", "unit"]);
  assert.deepEqual(
    Object.keys(manifest.documentTypes.Item).sort(),
    ["armor", "benefit", "drawback", "equipment", "event", "holding", "poison", "weapon", "weaponQuality"]
  );
});

test("pt-BR.json and en.json have 100% key parity", () => {
  const ptBR = readJson("lang/pt-BR.json");
  const en = readJson("lang/en.json");
  const ptKeys = collectLeafKeys(ptBR);
  const enKeys = collectLeafKeys(en);
  assert.deepEqual(ptKeys, enKeys);
});

test("all GOT_CONFIG i18n keys and specialties resolve in both pt-BR and en", () => {
  const ptBR = readJson("lang/pt-BR.json");
  const en = readJson("lang/en.json");

  assert.equal(Object.keys(GOT_CONFIG.ABILITIES).length, 19);

  for (const [abilityKey, ability] of Object.entries(GOT_CONFIG.ABILITIES)) {
    assert.ok(resolveKey(ptBR, ability.label), `Missing pt-BR key for ability ${abilityKey}: ${ability.label}`);
    assert.ok(resolveKey(en, ability.label), `Missing en key for ability ${abilityKey}: ${ability.label}`);
    for (const spec of ability.specialties) {
      const specKey = `GOT.Specialties.${spec}`;
      assert.ok(resolveKey(ptBR, specKey), `Missing pt-BR key for specialty: ${specKey}`);
      assert.ok(resolveKey(en, specKey), `Missing en key for specialty: ${specKey}`);
    }
  }

  const tables = [
    GOT_CONFIG.DIFFICULTIES,
    GOT_CONFIG.DISPOSITIONS,
    GOT_CONFIG.INTRIGUE_TECHNIQUES,
    GOT_CONFIG.WEAPON_QUALITIES,
    GOT_CONFIG.WEAPON_QUALITY_TIERS,
    GOT_CONFIG.ARMOR_QUALITIES,
    GOT_CONFIG.EQUIPPED_STATES,
    GOT_CONFIG.HOUSE_RESOURCES,
    GOT_CONFIG.HOUSE_ROLES,
    GOT_CONFIG.UNIT_TYPES,
    GOT_CONFIG.WARFARE_ORDERS,
    GOT_CONFIG.INITIATIVE_TYPES
  ];

  for (const table of tables) {
    for (const entry of Object.values(table)) {
      assert.ok(resolveKey(ptBR, entry.label), `Missing pt-BR key: ${entry.label}`);
      assert.ok(resolveKey(en, entry.label), `Missing en key: ${entry.label}`);
    }
  }
});
