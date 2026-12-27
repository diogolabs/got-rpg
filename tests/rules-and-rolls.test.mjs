import test from "node:test";
import assert from "node:assert/strict";
import {
  computeDegreesOfSuccess,
  buildRollFormula,
  evaluateWeaponDamage,
  computeWeaponAttackParams,
  matchCharacterSpecialty,
  formatWeaponQualityLabel,
  getWeaponQualityNumericValue
} from "../module/rolls/roll-math.mjs";
import { computeCharacterDerivedStats } from "../module/data/derived-math.mjs";

test("computeDegreesOfSuccess calculates failure and degrees 1..4+", () => {
  assert.deepEqual(computeDegreesOfSuccess(8, 9), {
    success: false,
    degrees: 0,
    labelKey: "GOT.Rolls.Failure"
  });
  assert.deepEqual(computeDegreesOfSuccess(9, 9), {
    success: true,
    degrees: 1,
    labelKey: "GOT.Rolls.Degree1"
  });
  assert.deepEqual(computeDegreesOfSuccess(13, 9), {
    success: true,
    degrees: 1,
    labelKey: "GOT.Rolls.Degree1"
  });
  assert.deepEqual(computeDegreesOfSuccess(14, 9), {
    success: true,
    degrees: 2,
    labelKey: "GOT.Rolls.Degree2"
  });
  assert.deepEqual(computeDegreesOfSuccess(19, 9), {
    success: true,
    degrees: 3,
    labelKey: "GOT.Rolls.Degree3"
  });
  assert.deepEqual(computeDegreesOfSuccess(24, 9), {
    success: true,
    degrees: 4,
    labelKey: "GOT.Rolls.Degree4Plus"
  });
});

test("buildRollFormula handles bonus dice, penalties, reroll 1s, and modifiers", () => {
  assert.deepEqual(
    buildRollFormula({ pool: 4, bonusDice: 2, dicePenalty: 1, rerollOnes: 1, modifier: 2 }),
    { valid: true, kept: 3, totalDice: 6, formula: "6d6r1kh3 + 2" }
  );

  assert.deepEqual(
    buildRollFormula({ pool: 3, bonusDice: 0, dicePenalty: 0, rerollOnes: 0, modifier: -1 }),
    { valid: true, kept: 3, totalDice: 3, formula: "3d6kh3 - 1" }
  );

  assert.deepEqual(
    buildRollFormula({ pool: 2, bonusDice: 1, dicePenalty: 2 }),
    { valid: false, kept: 0, totalDice: 0, formula: "" }
  );
});

test("evaluateWeaponDamage resolves canonical ability keys, structured inputs, quality tiers, and adaptable/powerful bonuses", () => {
  const abilities = { athletics: { rank: 4 }, agility: { rank: 3 } };
  assert.equal(evaluateWeaponDamage("athletics + 1", abilities), 5);
  assert.equal(
    evaluateWeaponDamage("athletics + 1", abilities, { isAdaptable: true, isTwoHanded: true }),
    6
  );
  assert.equal(evaluateWeaponDamage("agility - 5", abilities), 1);
  assert.equal(evaluateWeaponDamage("3", abilities), 3);
  assert.equal(
    evaluateWeaponDamage({ damageAbility: "athletics", damageModifier: 2 }, abilities, {
      qualityTier: "extraordinary",
      powerfulBonus: 2
    }),
    9
  );
  assert.equal(evaluateWeaponDamage({ damageAbility: "", damageModifier: 0 }, abilities), 0);
});

test("computeWeaponAttackParams enforces Chapter 9 Training penalty and Table 7-4 Quality Tiers", () => {
  // Whip (2B training) with 0B specialty -> -2D penalty
  const whip0 = computeWeaponAttackParams({ pool: 4, specialtyRank: 0, training: 2 });
  assert.equal(whip0.bonusDice, 0);
  assert.equal(whip0.trainingDicePenalty, 2);
  assert.equal(whip0.dicePenalty, 2);
  assert.equal(whip0.testLabel, "4D-2D");

  // Whip (2B training) with 1B specialty -> 0B and -1D penalty
  const whip1 = computeWeaponAttackParams({ pool: 4, specialtyRank: 1, training: 2 });
  assert.equal(whip1.bonusDice, 0);
  assert.equal(whip1.trainingDicePenalty, 1);
  assert.equal(whip1.testLabel, "4D-1D");

  // Whip (2B training) with 2B specialty -> 0B, no penalty
  const whip2 = computeWeaponAttackParams({ pool: 4, specialtyRank: 2, training: 2 });
  assert.equal(whip2.bonusDice, 0);
  assert.equal(whip2.trainingDicePenalty, 0);
  assert.equal(whip2.testLabel, "4D");

  // Superior weapon with 3B specialty and 1B training -> +2B and +1 modifier
  const sup = computeWeaponAttackParams({ pool: 4, specialtyRank: 3, training: 1, qualityTier: "superior" });
  assert.equal(sup.bonusDice, 2);
  assert.equal(sup.modifier, 1);
  assert.equal(sup.testLabel, "4D+2B+1");

  // Poor weapon -> -1D penalty
  const poor = computeWeaponAttackParams({ pool: 3, specialtyRank: 0, training: 0, qualityTier: "poor" });
  assert.equal(poor.tierDicePenalty, 1);
  assert.equal(poor.testLabel, "3D-1D");
});

test("matchCharacterSpecialty matches canonical keys against player-typed Portuguese labels", () => {
  const ptMap = { "GOT.Specialties.longBlades": "Lâminas Longas", "GOT.Specialties.bludgeons": "Esmagamento" };
  const loc = (k) => ptMap[k] ?? k;
  const specs = [{ key: "", label: "Laminas Longas", rank: 2 }];

  const matched = matchCharacterSpecialty(specs, "longBlades", loc);
  assert.equal(matched?.rank, 2);
  assert.equal(matchCharacterSpecialty(specs, "Lâminas Longas", loc)?.rank, 2);
  assert.equal(matchCharacterSpecialty(specs, "bludgeons", loc), null);
});

test("formatWeaponQualityLabel and getWeaponQualityNumericValue handle structured and legacy qualities", () => {
  const loc = (k) => ({ "GOT.WeaponQualities.shattering": "Estilhaçadora", "GOT.WeaponQualities.reload": "Recarga" }[k] ?? k);
  assert.equal(formatWeaponQualityLabel({ key: "shattering", name: "Estilhaçadora", value: "2" }, loc), "Estilhaçadora 2");
  assert.equal(formatWeaponQualityLabel({ key: "reload", name: "Recarga", value: "Maior" }, loc), "Recarga (Maior)");
  assert.equal(formatWeaponQualityLabel("shattering", loc), "Estilhaçadora");
  assert.equal(getWeaponQualityNumericValue([{ key: "bulk", value: "2" }], "bulk"), 2);
  assert.equal(getWeaponQualityNumericValue(["bulk"], "bulk"), 1);
});

test("computeCharacterDerivedStats calculates health, composure, defenses, armor, movement, and penalties", () => {
  const systemData = {
    abilities: {
      agility: { rank: 3, modifier: 0 },
      athletics: { rank: 4, modifier: 0 },
      awareness: { rank: 3, modifier: 0 },
      cunning: { rank: 2, modifier: 0 },
      endurance: { rank: 4, modifier: 0 },
      status: { rank: 3, modifier: 0 },
      will: { rank: 3, modifier: 0 }
    },
    combat: {
      health: { value: 12, max: 6, modifier: 0 },
      combatDefense: 6,
      combatDefenseBonus: 1,
      armorRating: 0,
      armorRatingBonus: 0,
      armorPenalty: 0,
      bulk: 0,
      injuries: 1,
      wounds: 1,
      fatigue: 1,
      movement: { base: 4, modifier: 0, total: 4, sprint: 16 }
    },
    intrigue: {
      composure: { value: 9, max: 6, modifier: 0 },
      intrigueDefense: 6,
      intrigueDefenseBonus: 0,
      frustration: 2
    },
    penalties: { testModifier: 0, dicePenalty: 0, intrigueModifier: 0 }
  };

  const items = [
    {
      type: "armor",
      system: { equipped: true, rating: 5, penalty: 3, bulk: 2 }
    },
    {
      type: "armor",
      system: { equipped: false, rating: 10, penalty: 6, bulk: 4 }
    },
    {
      type: "weapon",
      system: { equippedState: "owned", qualities: [{ key: "bulk", value: "2" }] }
    },
    {
      type: "weapon",
      system: { equippedState: "carried", qualities: [{ key: "bulk", value: "2" }] }
    }
  ];

  computeCharacterDerivedStats(systemData, items);

  assert.equal(systemData.combat.health.max, 12);
  assert.equal(systemData.intrigue.composure.max, 9);
  assert.equal(systemData.combat.armorRating, 5);
  assert.equal(systemData.combat.armorPenalty, 3);
  assert.equal(systemData.combat.bulk, 4);
  assert.equal(systemData.combat.combatDefense, 3 + 4 + 3 + 1 - 3);
  assert.equal(systemData.intrigue.intrigueDefense, 3 + 2 + 3);
  assert.equal(systemData.combat.movement.total, 2);
  assert.equal(systemData.combat.movement.sprint, 8);
  assert.deepEqual(systemData.penalties, {
    testModifier: -2,
    dicePenalty: 1,
    intrigueModifier: -2
  });
});
