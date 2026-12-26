import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  normalizeCharacterSubmitData,
  assignHouseMemberRole,
  findRoleHolderId
} from "../module/sheets/sheet-helpers.mjs";
import { buildCoatOfArmsSvg, randomHeraldryConfig } from "../module/sheets/heraldry-svg.mjs";
import { registerDiceSoNice, ROYAL_MARBLE_D6_LABELS } from "../module/rolls/dice-so-nice.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function walkHbs(dir) {
  const results = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      results.push(...walkHbs(full));
    } else if (entry.endsWith(".hbs")) {
      results.push(full);
    }
  }
  return results;
}

function resolveKey(obj, dotPath) {
  return dotPath.split(".").reduce((acc, part) => (acc && part in acc ? acc[part] : undefined), obj);
}

test("all expected Handlebars templates exist and are non-empty", () => {
  const expected = [
    "templates/actors/character-sheet.hbs",
    "templates/actors/house-sheet.hbs",
    "templates/actors/unit-sheet.hbs",
    "templates/actors/mount-sheet.hbs",
    "templates/items/item-sheet.hbs",
    "templates/chat/roll-card.hbs",
    "templates/chat/fortune-card.hbs",
    "templates/dialogs/roll-dialog.hbs",
    "templates/dialogs/house-creator.hbs",
    "templates/dialogs/house-fortune-dialog.hbs",
    "templates/dialogs/minor-house-dialog.hbs",
    "templates/dialogs/roll-resources-dialog.hbs"
  ];
  for (const rel of expected) {
    const content = readFileSync(resolve(ROOT, rel), "utf8");
    assert.ok(content.trim().length > 0, `Template is empty: ${rel}`);
  }
});

test("every localize key used in .hbs templates resolves in both pt-BR and en", () => {
  const ptBR = JSON.parse(readFileSync(resolve(ROOT, "lang/pt-BR.json"), "utf8"));
  const en = JSON.parse(readFileSync(resolve(ROOT, "lang/en.json"), "utf8"));

  const files = walkHbs(resolve(ROOT, "templates"));
  const pattern = /localize\s+["'](GOT\.[^"']+)["']/g;

  for (const file of files) {
    const content = readFileSync(file, "utf8");
    for (const match of content.matchAll(pattern)) {
      const key = match[1];
      assert.ok(resolveKey(ptBR, key), `Missing pt-BR key ${key} used in ${file}`);
      assert.ok(resolveKey(en, key), `Missing en key ${key} used in ${file}`);
    }
  }
});

test("normalizeCharacterSubmitData converts indexed specialty objects into ordered arrays", () => {
  const submitData = {
    name: "Jon Snow",
    system: {
      abilities: {
        fighting: {
          rank: 4,
          specialties: {
            "1": { key: "longBlades", rank: 2 },
            "0": { key: "brawling", rank: 1 }
          }
        },
        athletics: {
          rank: 3,
          specialties: [{ key: "run", label: "", rank: 1 }]
        }
      }
    }
  };

  const normalized = normalizeCharacterSubmitData(submitData);
  assert.deepEqual(normalized.system.abilities.fighting.specialties, [
    { key: "brawling", label: "", rank: 1 },
    { key: "longBlades", label: "", rank: 2 }
  ]);
  assert.deepEqual(normalized.system.abilities.athletics.specialties, [
    { key: "run", label: "", rank: 1 }
  ]);
  assert.equal(normalized.name, "Jon Snow");
  assert.equal(normalized.system.abilities.fighting.rank, 4);
});

test("character-sheet.hbs includes data-action='tab' on .got-tabs links", () => {
  const content = readFileSync(resolve(ROOT, "templates/actors/character-sheet.hbs"), "utf8");
  const navMatch = content.match(/<nav class="got-tabs[\s\S]*?<\/nav>/);
  assert.ok(navMatch, "Expected .got-tabs nav in character-sheet.hbs");
  assert.match(navMatch[0], /<a[^>]*data-action="tab"[^>]*>/);
});

test("every template with data-edit='img' also includes data-action='editImage'", () => {
  const files = walkHbs(resolve(ROOT, "templates"));
  for (const file of files) {
    const content = readFileSync(file, "utf8");
    const imgTags = content.match(/<img[^>]*data-edit="img"[^>]*>/g) ?? [];
    for (const tag of imgTags) {
      assert.match(tag, /data-action="editImage"/, `Missing data-action="editImage" in ${file}: ${tag}`);
    }
  }
});

test("parchment and dragon UI themes are present and registered in system.json", () => {
  const sys = JSON.parse(readFileSync(resolve(ROOT, "system.json"), "utf8"));
  assert.ok(sys.styles.includes("styles/themes.css"), "system.json must include styles/themes.css");
  assert.ok(sys.styles.includes("styles/house-sheet.css"), "system.json must include styles/house-sheet.css");

  const css = readFileSync(resolve(ROOT, "styles/themes.css"), "utf8");
  assert.match(css, /body\.got-theme-parchment/);
  assert.match(css, /body\.got-theme-dragon/);
  assert.match(css, /body\.got-theme-royal-marble/);
  assert.doesNotMatch(css, /got-theme-marble/);
  assert.match(
    css,
    /body\.got-theme-parchment #sidebar-tabs button\.ui-control\s*\{[^}]*background:\s*#feefd1;[^}]*color:\s*var\(--got-text\);/
  );

  const charCss = readFileSync(resolve(ROOT, "styles/character-sheet.css"), "utf8");
  assert.match(charCss, /body\.got-theme-dragon/);
  assert.match(charCss, /body\.got-theme-royal-marble/);
  assert.doesNotMatch(charCss, /got-theme-marble/);

  const houseCss = readFileSync(resolve(ROOT, "styles/house-sheet.css"), "utf8");
  assert.match(houseCss, /body\.got-theme-dragon/);
  assert.match(houseCss, /body\.got-theme-royal-marble/);
  assert.doesNotMatch(houseCss, /got-theme-marble/);

  for (const asset of ["marble-bg.jpg", "crown-top.png", "corner-lg.png", "checkbox-empty.png", "checkbox-checked.png"]) {
    assert.ok(statSync(resolve(ROOT, "assets/themes/royal-marble", asset)).size > 0, `Missing royal-marble asset: ${asset}`);
  }
  for (let i = 1; i <= 6; i++) {
    assert.ok(statSync(resolve(ROOT, `assets/themes/royal-marble/dice/d6-${i}.png`)).size > 0, `Missing d6-${i}.png`);
  }
});

test("registerDiceSoNice registers Royal Marble 3D d6 preset and colorset", () => {
  const calls = { system: null, texture: null, colorset: null, preset: null };
  registerDiceSoNice({
    addSystem: (cfg) => { calls.system = cfg; },
    addTexture: (id, cfg) => { calls.texture = { id, cfg }; },
    addColorset: (cfg) => { calls.colorset = cfg; },
    addDicePreset: (cfg) => { calls.preset = cfg; }
  });
  assert.equal(calls.system?.id, "got-royal-marble");
  assert.equal(calls.texture?.id, "got-royal-marble");
  assert.equal(calls.colorset?.name, "got-royal-marble");
  assert.equal(calls.preset?.type, "d6");
  assert.deepEqual(calls.preset?.labels, ROYAL_MARBLE_D6_LABELS);
});

test("buildCoatOfArmsSvg produces valid SVG and randomHeraldryConfig returns valid keys", () => {
  const cfg = randomHeraldryConfig();
  const svg = buildCoatOfArmsSvg(cfg);
  assert.match(svg, /^<svg[^>]*>[\s\S]*<\/svg>$/);
  assert.match(svg, /clip-path="url\(#got_shield_[^"]+\)"/);
});

test("character-sheet.hbs has createItem '+' buttons for all item sections", () => {
  const content = readFileSync(resolve(ROOT, "templates/actors/character-sheet.hbs"), "utf8");
  for (const type of ["weapon", "armor", "benefit", "drawback", "equipment", "poison"]) {
    assert.match(
      content,
      new RegExp(`data-action="createItem"[^>]*data-type="${type}"`),
      `Missing createItem button for ${type} in character-sheet.hbs`
    );
  }
});

test("house-sheet.hbs has editCoatOfArms, labeled Base/Mod resources, members list with role selector, and createItem buttons", () => {
  const content = readFileSync(resolve(ROOT, "templates/actors/house-sheet.hbs"), "utf8");
  assert.match(content, /data-action="editCoatOfArms"/);
  assert.match(content, /data-action="openMember"/);
  assert.match(content, /class="got-house-members-list"/);
  assert.match(content, /data-member-role-select/);
  assert.match(content, /GOT\.Sheets\.House\.Members/);
  assert.match(content, /GOT\.Sheets\.House\.SelectRole/);
  assert.match(content, /GOT\.Sheets\.House\.Base/);
  assert.match(content, /GOT\.Sheets\.House\.Mod/);
  for (const type of ["holding", "event"]) {
    assert.match(
      content,
      new RegExp(`data-action="createItem"[^>]*data-type="${type}"`),
      `Missing createItem button for ${type} in house-sheet.hbs`
    );
  }
});

test("assignHouseMemberRole enforces only one Lord/Lady (head) per house and allows reassignment after clearing or leaving", () => {
  const members = ["charA", "charB", "charC"];

  // Assign Lord to charA
  const r1 = assignHouseMemberRole({}, "charA", "head", members);
  assert.equal(r1.ok, true);
  assert.equal(r1.headId, "charA");
  assert.equal(r1.memberRoles.charA, "head");

  // Assign Maester to charB (non-unique)
  const r2 = assignHouseMemberRole(r1.memberRoles, "charB", "maester", members);
  assert.equal(r2.ok, true);
  assert.equal(r2.headId, "charA");
  assert.equal(r2.memberRoles.charB, "maester");

  // Attempt to assign a second Lord to charC -> blocked
  const r3 = assignHouseMemberRole(r2.memberRoles, "charC", "head", members);
  assert.equal(r3.ok, false);
  assert.equal(r3.reason, "uniqueRoleTaken");
  assert.equal(r3.holderId, "charA");

  // Reassigning same member as head is idempotent
  const r4 = assignHouseMemberRole(r2.memberRoles, "charA", "head", members);
  assert.equal(r4.ok, true);
  assert.equal(r4.headId, "charA");

  // Clear charA's role, then charC can become Lord
  const r5 = assignHouseMemberRole(r2.memberRoles, "charA", "", members);
  assert.equal(r5.ok, true);
  assert.equal(r5.headId, null);
  assert.equal("charA" in r5.memberRoles, false);

  const r6 = assignHouseMemberRole(r5.memberRoles, "charC", "head", members);
  assert.equal(r6.ok, true);
  assert.equal(r6.headId, "charC");
  assert.equal(findRoleHolderId(r6.memberRoles, "head", members), "charC");

  // If charC leaves the house (no longer in validMemberIds), charB can become Lord
  const r7 = assignHouseMemberRole(r6.memberRoles, "charB", "head", ["charA", "charB"]);
  assert.equal(r7.ok, true);
  assert.equal(r7.headId, "charB");
  assert.equal("charC" in r7.memberRoles, false);

  // Invalid role is rejected
  const r8 = assignHouseMemberRole(r7.memberRoles, "charA", "unknownRole", ["charA", "charB"]);
  assert.equal(r8.ok, false);
  assert.equal(r8.reason, "invalidRole");
});

test("character-sheet.hbs uses 2-page Stitch folio tabs (front, back), trackers, and inline specialty editor", () => {
  const sys = JSON.parse(readFileSync(resolve(ROOT, "system.json"), "utf8"));
  assert.ok(sys.styles.includes("styles/character-sheet.css"), "system.json must include styles/character-sheet.css");

  const content = readFileSync(resolve(ROOT, "templates/actors/character-sheet.hbs"), "utf8");
  for (const tab of ["front", "back"]) {
    assert.match(content, new RegExp(`data-tab="${tab}"`), `Missing tab ${tab} in character-sheet.hbs`);
  }
  for (const action of ["openAddSpecialty", "saveSpecialty", "setHealth", "setComposure", "setFrustration", "setInjuries", "setWounds", "rollWeapon"]) {
    assert.match(content, new RegExp(`data-action="${action}"`), `Missing action ${action} in character-sheet.hbs`);
  }
  assert.match(content, /data-specialty-name/);
  assert.match(content, /data-specialty-rank/);
});

test("item-sheet.hbs has weapon specialty dropdown, damage ability/modifier fields, quality tier, and drag-and-drop qualities", () => {
  const content = readFileSync(resolve(ROOT, "templates/items/item-sheet.hbs"), "utf8");
  assert.match(content, /name="system\.specialtyKey"/);
  assert.match(content, /name="system\.damageAbility"/);
  assert.match(content, /name="system\.damageModifier"/);
  assert.match(content, /name="system\.qualityTier"/);
  assert.match(content, /data-weapon-qualities-dropzone/);
  assert.match(content, /data-action="addWeaponQuality"/);
  assert.match(content, /data-action="removeWeaponQuality"/);
});
