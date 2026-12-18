import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  HOUSE_FOUNDINGS,
  HOUSE_FORTUNE_OUTCOMES,
  HOUSE_HISTORICAL_EVENTS,
  HOUSE_HOLDING_CATALOG,
  HOUSE_REALMS,
  HOUSE_RESOURCE_KEYS,
  computeHouseFortuneContext,
  generateHouseName,
  generateRandomHouseData,
  getInfluenceMaxStatus,
  getLawFortuneModifier,
  getNextYoungerFounding,
  getPopulationFortuneModifier,
  getResourceRatingKey,
  isHouseBlank,
  resolveFoundingByRoll,
  resolveHistoricalEventByRoll,
  resolveHouseFortuneOutcome,
  resolveRealmByRoll,
  rollEventModifiers
} from "../module/house/house-rules.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function resolveKey(obj, dotPath) {
  return dotPath.split(".").reduce((acc, part) => (acc && part in acc ? acc[part] : undefined), obj);
}

test("Table 6-1 & 6-2 cover all 3d6 rolls (3..18) and 10 realms with all 7 resource modifiers", () => {
  assert.equal(Object.keys(HOUSE_REALMS).length, 10);
  const seenRealms = new Set();
  for (let roll = 3; roll <= 18; roll++) {
    const realm = resolveRealmByRoll(roll);
    assert.ok(realm && realm.key in HOUSE_REALMS, `Missing realm for roll ${roll}`);
    seenRealms.add(realm.key);
  }
  assert.equal(seenRealms.size, 10);

  for (const realm of Object.values(HOUSE_REALMS)) {
    for (const resKey of HOUSE_RESOURCE_KEYS) {
      assert.equal(typeof realm.modifiers[resKey], "number", `Missing ${resKey} mod for ${realm.key}`);
    }
  }

  // Spot checks against Table 6-2
  assert.equal(HOUSE_REALMS.north.modifiers.lands, 20);
  assert.equal(HOUSE_REALMS.north.modifiers.law, -10);
  assert.equal(HOUSE_REALMS.westerlands.modifiers.wealth, 20);
  assert.equal(HOUSE_REALMS.kingsLanding.modifiers.law, 20);
  assert.equal(HOUSE_REALMS.dorne.modifiers.power, 10);
  assert.equal(HOUSE_REALMS.dorne.modifiers.lands, 10);
});

test("Table 6-3 covers all 1d6 founding rolls and getNextYoungerFounding advances one era", () => {
  for (let roll = 1; roll <= 6; roll++) {
    const f = resolveFoundingByRoll(roll);
    assert.equal(f.roll, roll);
  }
  assert.equal(getNextYoungerFounding("ancient").key, "veryOld");
  assert.equal(getNextYoungerFounding("traditional").key, "recent");
  assert.equal(getNextYoungerFounding("new").key, "new");
});

test("Table 6-4 covers all 3d6 historical event rolls (3..18) and Infrastructure picks two distinct resources", () => {
  for (let roll = 3; roll <= 18; roll++) {
    const evt = resolveHistoricalEventByRoll(roll);
    assert.equal(evt.roll, roll);
  }
  const infraMods = rollEventModifiers("infrastructure", ["defense", "wealth"], () => 0.5);
  assert.equal(infraMods.defense, 4);
  assert.equal(infraMods.wealth, 4);
  assert.equal(infraMods.lands, 0);

  // Madness (+6 - 2d6) with rng=0 => 6 - 2 = +4; with rng=0.99 => 6 - 12 = -6
  const madHigh = rollEventModifiers("madness", [], () => 0);
  const madLow = rollEventModifiers("madness", [], () => 0.99);
  assert.equal(madHigh.defense, 4);
  assert.equal(madLow.defense, -6);
});

test("Table 6-5 Influence -> Max Status, Law Fortune, Population Fortune, and Table 6-18 House Fortune", () => {
  assert.equal(getInfluenceMaxStatus(0), 2);
  assert.equal(getInfluenceMaxStatus(10), 2);
  assert.equal(getInfluenceMaxStatus(11), 3);
  assert.equal(getInfluenceMaxStatus(35), 4);
  assert.equal(getInfluenceMaxStatus(45), 5);
  assert.equal(getInfluenceMaxStatus(55), 6);
  assert.equal(getInfluenceMaxStatus(65), 7);
  assert.equal(getInfluenceMaxStatus(75), 8);

  assert.equal(getLawFortuneModifier(0), -20);
  assert.equal(getLawFortuneModifier(17), -5);
  assert.equal(getLawFortuneModifier(45), 0);
  assert.equal(getLawFortuneModifier(75), 5);

  assert.equal(getPopulationFortuneModifier(0), -10);
  assert.equal(getPopulationFortuneModifier(19), 0);
  assert.equal(getPopulationFortuneModifier(35), 3);
  assert.equal(getPopulationFortuneModifier(75), -10);

  // Every integer from -5 to 50 resolves to a valid Table 6-18 outcome
  for (let n = -5; n <= 50; n++) {
    const outcome = resolveHouseFortuneOutcome(n);
    assert.ok(outcome.key in HOUSE_FORTUNE_OUTCOMES, `Invalid fortune outcome for ${n}`);
  }
  assert.equal(resolveHouseFortuneOutcome(2).key, "disaster");
  assert.equal(resolveHouseFortuneOutcome(5).key, "disaster");
  assert.equal(resolveHouseFortuneOutcome(12).key, "boon");
  assert.equal(resolveHouseFortuneOutcome(16).key, "bane");
  assert.equal(resolveHouseFortuneOutcome(28).key, "boon");
  assert.equal(resolveHouseFortuneOutcome(36).key, "boon");
  assert.equal(resolveHouseFortuneOutcome(42).key, "boon");
});

test("computeHouseFortuneContext aggregates Law, Population, Holdings, Banner Houses, and Steward Status", () => {
  const houseSystem = {
    resources: {
      law: { total: 17 },        // -5
      population: { total: 35 }, // +3
      influence: { total: 35 }   // Max Status 4
    },
    fortuneModifier: 1
  };
  const holdings = [
    { name: "Meistre", type: "holding", system: { resource: "wealth", fortuneModifier: 3, fortuneDice: "" } },
    { name: "Bosque Divino", type: "holding", system: { resource: "wealth", fortuneModifier: 0, fortuneDice: "2d6 - 6" } },
    { name: "Brasão Vassalo (1º)", type: "holding", system: { resource: "power", fortuneModifier: 0, fortuneDice: "" } }
  ];
  const members = [
    { id: "m1", name: "Lorde Brandon", role: "head", statusRank: 4, stewardshipRank: 1 },
    { id: "m2", name: "Meistre Tyren", role: "steward", statusRank: 3, stewardshipRank: 2 }
  ];

  const ctx = computeHouseFortuneContext(houseSystem, holdings, members);
  assert.equal(ctx.rollerId, "m2");
  assert.equal(ctx.pool, 3);
  assert.equal(ctx.bonusDice, 2);
  assert.equal(ctx.bannerHouseDice, 1);
  assert.equal(ctx.lawMod, -5);
  assert.equal(ctx.populationMod, 3);
  assert.equal(ctx.holdingsMod, 3);
  assert.equal(ctx.manualMod, 1);
  assert.equal(ctx.totalNumericMod, 2);
  assert.equal(ctx.holdingDiceFormulas.length, 1);
  assert.equal(ctx.holdingDiceFormulas[0].formula, "2d6 - 6");

  // Fallback to House Max Status when no members are linked
  const fallbackCtx = computeHouseFortuneContext(houseSystem, [], []);
  assert.equal(fallbackCtx.pool, 4);
  assert.equal(fallbackCtx.bonusDice, 0);
});

test("isHouseBlank distinguishes brand-new empty House sheets from edited House sheets", () => {
  const blank = {
    system: {
      realm: "",
      realmKey: "",
      liege: "",
      motto: "",
      founding: "",
      houseCreated: false,
      resources: Object.fromEntries(HOUSE_RESOURCE_KEYS.map((k) => [k, { base: 0, modifier: 0, description: "" }]))
    },
    items: []
  };
  assert.equal(isHouseBlank(blank), true);

  const editedResource = structuredClone(blank);
  editedResource.system.resources.defense.base = 20;
  assert.equal(isHouseBlank(editedResource), false);

  const editedRealm = structuredClone(blank);
  editedRealm.system.realm = "O Norte";
  assert.equal(isHouseBlank(editedRealm), false);

  const createdFlag = structuredClone(blank);
  createdFlag.system.houseCreated = true;
  assert.equal(isHouseBlank(createdFlag), false);

  const withItems = structuredClone(blank);
  withItems.items = [{ id: "i1", type: "holding" }];
  assert.equal(isHouseBlank(withItems), false);
});

test("generateRandomHouseData builds valid Noble (7d6) and Minor/Banner (5d6) Houses", () => {
  let seed = 42;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const noble = generateRandomHouseData({ mode: "normal", realmKey: "north", playerCount: 4 }, rng);
  assert.equal(noble.dicePerResource, 7);
  assert.equal(noble.realmKey, "north");
  assert.ok(noble.events.length >= 1);
  assert.equal(noble.events[0].isOrigin, true);
  for (const key of HOUSE_RESOURCE_KEYS) {
    assert.ok(noble.startingResources[key] >= 1);
    assert.ok(noble.finalResources[key] >= 0);
  }

  const minor = generateRandomHouseData(
    { mode: "minor", realmKey: "north", liegeFoundingKey: "traditional", liegeInfluenceCap: 15 },
    rng
  );
  assert.equal(minor.dicePerResource, 5);
  assert.equal(minor.foundingKey, "recent");
  assert.ok(minor.startingResources.influence <= 15);
  assert.ok(generateHouseName(rng).length > 3);
});

test("all House rules i18n keys resolve in both pt-BR.json and en.json", () => {
  const ptBR = JSON.parse(readFileSync(resolve(ROOT, "lang/pt-BR.json"), "utf8"));
  const en = JSON.parse(readFileSync(resolve(ROOT, "lang/en.json"), "utf8"));

  const keysToCheck = [];
  for (const r of Object.values(HOUSE_REALMS)) keysToCheck.push(r.label, r.liege);
  for (const f of Object.values(HOUSE_FOUNDINGS)) keysToCheck.push(f.label, f.era);
  for (const e of Object.values(HOUSE_HISTORICAL_EVENTS)) keysToCheck.push(e.label, e.description, e.origin);
  for (const o of Object.values(HOUSE_FORTUNE_OUTCOMES)) keysToCheck.push(o.label, o.description, o.effect);
  for (const list of Object.values(HOUSE_HOLDING_CATALOG)) {
    for (const item of list) keysToCheck.push(item.label);
  }
  for (const resKey of HOUSE_RESOURCE_KEYS) {
    for (const sampleVal of [0, 5, 15, 25, 35, 45, 55, 65]) {
      keysToCheck.push(getResourceRatingKey(resKey, sampleVal));
    }
  }

  for (const k of keysToCheck) {
    assert.ok(resolveKey(ptBR, k), `Missing pt-BR key: ${k}`);
    assert.ok(resolveKey(en, k), `Missing en key: ${k}`);
  }
});
