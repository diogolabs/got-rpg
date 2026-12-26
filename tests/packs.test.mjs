import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { GOT_CONFIG } from "../module/config.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const EXPECTED_MINIMUMS = {
  armas: 50,
  "qualidades-armas": 23,
  armaduras: 15,
  venenos: 15,
  equipamentos: 40,
  beneficios: 100,
  desvantagens: 30,
  posses: 35,
  "eventos-historicos": 16,
  unidades: 17,
  montarias: 15
};

test("every pack in system.json has a valid, complete JSON source with canonical keys and unique names", () => {
  const manifest = JSON.parse(readFileSync(resolve(ROOT, "system.json"), "utf8"));
  assert.equal(manifest.packs.length, 11);

  for (const pack of manifest.packs) {
    const srcPath = resolve(ROOT, "src/packs", pack.name, `${pack.name}.json`);
    const entries = JSON.parse(readFileSync(srcPath, "utf8"));
    assert.ok(Array.isArray(entries) && entries.length > 0, `Pack ${pack.name} must be non-empty`);
    const minCount = EXPECTED_MINIMUMS[pack.name] ?? 1;
    assert.ok(
      entries.length >= minCount,
      `Pack ${pack.name} expected at least ${minCount} entries, got ${entries.length}`
    );

    const validTypes = Object.keys(manifest.documentTypes[pack.type]);
    const seenNames = new Set();

    for (const entry of entries) {
      assert.ok(entry.name, `Entry in ${pack.name} missing name`);
      assert.ok(!seenNames.has(entry.name), `Duplicate entry name '${entry.name}' in ${pack.name}`);
      seenNames.add(entry.name);
      assert.ok(validTypes.includes(entry.type), `Invalid type ${entry.type} in ${pack.name}`);

      if (entry.type === "weapon") {
        assert.ok(entry.system.abilityKey in GOT_CONFIG.ABILITIES);
        assert.ok(
          entry.system.damageAbility === "" || entry.system.damageAbility in GOT_CONFIG.ABILITIES,
          `Invalid damageAbility '${entry.system.damageAbility}' on ${entry.name}`
        );
        for (const q of entry.system.qualities ?? []) {
          const key = typeof q === "string" ? q : q.key;
          assert.ok(key in GOT_CONFIG.WEAPON_QUALITIES, `Unknown weapon quality ${key}`);
        }
      }
      if (entry.type === "weaponQuality") {
        assert.ok(entry.system.key in GOT_CONFIG.WEAPON_QUALITIES, `Unknown weaponQuality key ${entry.system.key}`);
      }
      if (entry.type === "armor") {
        for (const q of entry.system.qualities ?? []) {
          assert.ok(q in GOT_CONFIG.ARMOR_QUALITIES, `Unknown armor quality ${q}`);
        }
      }
      if (entry.type === "holding") {
        assert.ok(entry.system.resource in GOT_CONFIG.HOUSE_RESOURCES);
      }
      if (entry.type === "unit") {
        assert.ok(entry.system.unitType in GOT_CONFIG.UNIT_TYPES);
      }
    }
  }
});

test("every pack in system.json has a compiled LevelDB database under packs/", () => {
  const manifest = JSON.parse(readFileSync(resolve(ROOT, "system.json"), "utf8"));
  for (const pack of manifest.packs) {
    const outDir = resolve(ROOT, pack.path);
    assert.ok(existsSync(outDir), `Compiled pack directory missing: ${pack.path}`);
    const files = readdirSync(outDir);
    assert.ok(files.includes("CURRENT"), `Missing LevelDB CURRENT file in ${pack.path}`);
    assert.ok(
      files.some((f) => f.startsWith("MANIFEST-")),
      `Missing LevelDB MANIFEST file in ${pack.path}`
    );
    assert.ok(
      files.some((f) => f.endsWith(".ldb") || f.endsWith(".log")),
      `Missing LevelDB data files in ${pack.path}`
    );
  }
});
