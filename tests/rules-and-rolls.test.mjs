import test from "node:test";
import assert from "node:assert/strict";
import {
  computeDegreesOfSuccess,
  buildRollFormula,
  evaluateWeaponDamage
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

test("evaluateWeaponDamage resolves canonical ability keys and adaptable two-handed bonus", () => {
  const abilities = { athletics: { rank: 4 }, agility: { rank: 3 } };
  assert.equal(evaluateWeaponDamage("athletics + 1", abilities), 5);
  assert.equal(
    evaluateWeaponDamage("athletics + 1", abilities, { isAdaptable: true, isTwoHanded: true }),
    6
  );
  assert.equal(evaluateWeaponDamage("agility - 5", abilities), 1);
  assert.equal(evaluateWeaponDamage("3", abilities), 3);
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
    }
  ];

  computeCharacterDerivedStats(systemData, items);

  assert.equal(systemData.combat.health.max, 12);
  assert.equal(systemData.intrigue.composure.max, 9);
  assert.equal(systemData.combat.armorRating, 5);
  assert.equal(systemData.combat.armorPenalty, 3);
  assert.equal(systemData.combat.bulk, 2);
  assert.equal(systemData.combat.combatDefense, 3 + 4 + 3 + 1 - 3);
  assert.equal(systemData.intrigue.intrigueDefense, 3 + 2 + 3);
  assert.equal(systemData.combat.movement.total, 3);
  assert.equal(systemData.combat.movement.sprint, 12);
  assert.deepEqual(systemData.penalties, {
    testModifier: -2,
    dicePenalty: 1,
    intrigueModifier: -2
  });
});
