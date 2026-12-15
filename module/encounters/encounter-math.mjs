/**
 * Pure encounter rule helpers for Intrigue (Ch. 8), Tournaments (Ch. 9), and Warfare (Ch. 10).
 */

/**
 * Computes raw and net Influence dealt in an Intrigue exchange.
 * @param {object} params
 * @param {number} params.degrees
 * @param {number} params.abilityRank
 * @param {number} [params.dispositionDr=0]
 * @returns {{ raw: number, net: number }}
 */
export function computeIntrigueInfluence({ degrees, abilityRank, dispositionDr = 0 }) {
  const deg = Math.max(0, Number(degrees) || 0);
  if (deg <= 0) return { raw: 0, net: 0 };

  const rank = Math.max(0, Number(abilityRank) || 0);
  const dr = Math.max(0, Number(dispositionDr) || 0);
  const raw = rank * deg;
  const net = Math.max(0, raw - dr);
  return { raw, net };
}

/**
 * Resolves a jousting pass (Chapter 9 - Tournaments).
 * @param {object} params
 * @param {number} params.attackerDegrees
 * @param {number} params.defenderDegrees
 * @returns {{ winner: "attacker"|"defender"|"tie", winnerDegrees: number, lanceBroken: boolean, unseated: boolean, points: number }}
 */
export function resolveJoustPass({ attackerDegrees, defenderDegrees }) {
  const atk = Math.max(0, Number(attackerDegrees) || 0);
  const def = Math.max(0, Number(defenderDegrees) || 0);

  if (atk === def) {
    return {
      winner: "tie",
      winnerDegrees: atk,
      lanceBroken: atk >= 1,
      unseated: false,
      points: atk >= 1 ? 1 : 0
    };
  }

  const winner = atk > def ? "attacker" : "defender";
  const winnerDegrees = Math.max(atk, def);
  const lanceBroken = winnerDegrees >= 1;
  const unseated = winnerDegrees >= 3;
  const points = unseated ? 3 : lanceBroken ? 1 : 0;

  return { winner, winnerDegrees, lanceBroken, unseated, points };
}

/**
 * Resolves warfare damage against a Military Unit (Chapter 10).
 * @param {object} params
 * @param {number} params.attackDegrees
 * @param {number} params.baseDamage
 * @param {number} [params.targetArmorRating=0]
 * @param {number} [params.currentHealth=6]
 * @returns {{ rawDamage: number, netDamage: number, remainingHealth: number, disorganized: boolean, routed: boolean }}
 */
export function resolveWarfareDamage({
  attackDegrees,
  baseDamage,
  targetArmorRating = 0,
  currentHealth = 6
}) {
  const deg = Math.max(0, Number(attackDegrees) || 0);
  const dmg = Math.max(0, Number(baseDamage) || 0);
  const ar = Math.max(0, Number(targetArmorRating) || 0);
  const hp = Math.max(0, Number(currentHealth) || 0);

  const rawDamage = deg * dmg;
  const netDamage = Math.max(0, rawDamage - ar);
  const remainingHealth = Math.max(0, hp - netDamage);
  const disorganized = netDamage > 0 && remainingHealth > 0;
  const routed = remainingHealth <= 0;

  return { rawDamage, netDamage, remainingHealth, disorganized, routed };
}
