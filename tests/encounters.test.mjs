import test from "node:test";
import assert from "node:assert/strict";
import {
  computeIntrigueInfluence,
  resolveJoustPass,
  resolveWarfareDamage
} from "../module/encounters/encounter-math.mjs";

test("computeIntrigueInfluence applies degrees and disposition DR", () => {
  assert.deepEqual(
    computeIntrigueInfluence({ degrees: 2, abilityRank: 4, dispositionDr: 3 }),
    { raw: 8, net: 5 }
  );
  assert.deepEqual(
    computeIntrigueInfluence({ degrees: 0, abilityRank: 4, dispositionDr: 3 }),
    { raw: 0, net: 0 }
  );
  assert.deepEqual(
    computeIntrigueInfluence({ degrees: 1, abilityRank: 2, dispositionDr: 6 }),
    { raw: 2, net: 0 }
  );
});

test("resolveJoustPass determines winner, broken lance, unseat, and points", () => {
  assert.deepEqual(resolveJoustPass({ attackerDegrees: 3, defenderDegrees: 1 }), {
    winner: "attacker",
    winnerDegrees: 3,
    lanceBroken: true,
    unseated: true,
    points: 3
  });
  assert.deepEqual(resolveJoustPass({ attackerDegrees: 1, defenderDegrees: 2 }), {
    winner: "defender",
    winnerDegrees: 2,
    lanceBroken: true,
    unseated: false,
    points: 1
  });
  assert.deepEqual(resolveJoustPass({ attackerDegrees: 1, defenderDegrees: 1 }), {
    winner: "tie",
    winnerDegrees: 1,
    lanceBroken: true,
    unseated: false,
    points: 1
  });
});

test("resolveWarfareDamage computes net damage, disorganization, and rout", () => {
  assert.deepEqual(
    resolveWarfareDamage({ attackDegrees: 2, baseDamage: 3, targetArmorRating: 2, currentHealth: 9 }),
    { rawDamage: 6, netDamage: 4, remainingHealth: 5, disorganized: true, routed: false }
  );
  assert.deepEqual(
    resolveWarfareDamage({ attackDegrees: 3, baseDamage: 4, targetArmorRating: 2, currentHealth: 9 }),
    { rawDamage: 12, netDamage: 10, remainingHealth: 0, disorganized: false, routed: true }
  );
});
