import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { GOT_CONFIG } from "../module/config.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

test("every pack in system.json has a valid, non-empty JSON source with canonical keys", () => {
  const manifest = JSON.parse(readFileSync(resolve(ROOT, "system.json"), "utf8"));
  assert.equal(manifest.packs.length, 10);

  for (const pack of manifest.packs) {
    const srcPath = resolve(ROOT, "src/packs", pack.name, `${pack.name}.json`);
    const entries = JSON.parse(readFileSync(srcPath, "utf8"));
    assert.ok(Array.isArray(entries) && entries.length > 0, `Pack ${pack.name} must be non-empty`);

    const validTypes = Object.keys(manifest.documentTypes[pack.type]);
    for (const entry of entries) {
      assert.ok(entry.name, `Entry in ${pack.name} missing name`);
      assert.ok(validTypes.includes(entry.type), `Invalid type ${entry.type} in ${pack.name}`);

      if (entry.type === "weapon") {
        assert.ok(entry.system.abilityKey in GOT_CONFIG.ABILITIES);
        for (const q of entry.system.qualities ?? []) {
          assert.ok(q in GOT_CONFIG.WEAPON_QUALITIES, `Unknown weapon quality ${q}`);
        }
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
