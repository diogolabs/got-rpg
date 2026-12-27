import { getWeaponQualityNumericValue } from "../rolls/roll-math.mjs";

/**
 * Pure derived-stats calculation for Character actors.
 * Separated from Foundry document lifecycle for unit testing in Node.
 */

/**
 * Computes derived combat, intrigue, movement, and penalty values on character system data.
 * Mutates `systemData` in place and returns it.
 * @param {object} systemData
 * @param {Array<{ type: string, system: object }>} [items=[]]
 * @returns {object}
 */
export function computeCharacterDerivedStats(systemData, items = []) {
  const abilities = systemData.abilities ?? {};
  const rank = (key) => Number(abilities[key]?.rank ?? 2) + Number(abilities[key]?.modifier ?? 0);

  const agility = rank("agility");
  const athletics = rank("athletics");
  const awareness = rank("awareness");
  const cunning = rank("cunning");
  const endurance = rank("endurance");
  const status = rank("status");
  const will = rank("will");

  let armorRating = 0;
  let armorPenalty = 0;
  let totalBulk = 0;

  for (const item of items) {
    if (item?.type === "armor" && item.system?.equipped) {
      armorRating += Number(item.system.rating ?? 0);
      armorPenalty += Number(item.system.penalty ?? 0);
      totalBulk += Number(item.system.bulk ?? 0);
    } else if (
      item?.type === "weapon" &&
      item.system?.equippedState &&
      item.system.equippedState !== "owned" &&
      item.system.equippedState !== "unequipped"
    ) {
      totalBulk += getWeaponQualityNumericValue(item.system.qualities, "bulk", 1);
    }
  }

  const combat = systemData.combat;
  combat.armorRating = armorRating + Number(combat.armorRatingBonus ?? 0);
  combat.armorPenalty = armorPenalty;
  combat.bulk = totalBulk;
  combat.health.max = Math.max(1, endurance * 3 + Number(combat.health.modifier ?? 0));
  combat.combatDefense = Math.max(
    1,
    agility + athletics + awareness + Number(combat.combatDefenseBonus ?? 0) - armorPenalty
  );

  const baseMove = Number(combat.movement.base ?? 4);
  const moveMod = Number(combat.movement.modifier ?? 0);
  combat.movement.total = Math.max(1, baseMove - Math.floor(totalBulk / 2) + moveMod);
  combat.movement.sprint = combat.movement.total * 4;

  const intrigue = systemData.intrigue;
  intrigue.composure.max = Math.max(1, will * 3 + Number(intrigue.composure.modifier ?? 0));
  intrigue.intrigueDefense = Math.max(
    1,
    awareness + cunning + status + Number(intrigue.intrigueDefenseBonus ?? 0)
  );

  // Penalties from injuries (-1 per injury to test results) and wounds (-1D per wound)
  const injuries = Math.max(0, Number(combat.injuries ?? 0));
  const wounds = Math.max(0, Number(combat.wounds ?? 0));
  const fatigue = Math.max(0, Number(combat.fatigue ?? 0));
  const frustration = Math.max(0, Number(intrigue.frustration ?? 0));

  systemData.penalties = {
    testModifier: -(injuries + fatigue),
    dicePenalty: wounds,
    intrigueModifier: -frustration
  };

  return systemData;
}
