import { GOT_CONFIG } from "../config.mjs";
import { buildRollFormula } from "../rolls/roll-math.mjs";
import {
  HOUSE_RESOURCE_KEYS,
  computeHouseFortuneContext,
  resolveHouseFortuneOutcome
} from "./house-rules.mjs";

/**
 * Extracts Status rank and Stewardship specialty bonus dice from a linked Character actor.
 * @param {Actor} actor
 * @param {string} role
 */
function extractMemberStats(actor, role) {
  const statusAbility = actor?.system?.abilities?.status;
  const statusRank = Math.max(1, Number(statusAbility?.rank ?? 2));
  const specialties = Array.isArray(statusAbility?.specialties) ? statusAbility.specialties : [];
  const stewardshipSpec = specialties.find((s) => s?.key === "stewardship");
  const stewardshipRank = Math.max(0, Number(stewardshipSpec?.rank ?? 0));
  return {
    id: actor.id,
    name: actor.name,
    role,
    statusRank,
    stewardshipRank
  };
}

/**
 * Builds the House Fortune context from a Foundry House actor.
 * @param {Actor} houseActor
 */
export function buildHouseFortuneContextForActor(houseActor) {
  const memberRoles = houseActor.system?.memberRoles ?? {};
  const linkedChars = (game.actors?.contents ?? [])
    .filter((a) => a.type === "character" && a.system?.house === houseActor.uuid)
    .map((a) => extractMemberStats(a, memberRoles[a.id] ?? ""));

  const holdings = houseActor.items?.contents?.filter((i) => i.type === "holding") ?? [];
  const ctx = computeHouseFortuneContext(houseActor.system, holdings, linkedChars);
  return { ...ctx, members: linkedChars };
}

/**
 * Formats a signed integer ("+3", "-5", "+0").
 * @param {number} value
 */
function fmtSigned(value) {
  const n = Number(value ?? 0);
  return n >= 0 ? `+${n}` : `${n}`;
}

/**
 * Executes a House Fortune (Sorte da Casa) roll and posts the enriched chat card.
 * @param {Actor} houseActor
 * @param {object} params
 */
export async function executeHouseFortuneRoll(houseActor, params = {}) {
  const ctx = buildHouseFortuneContextForActor(houseActor);

  // Rule p. 153: Players may choose NOT to roll House Fortune and instead gain +1 to any resource.
  if (params.skipRoll && HOUSE_RESOURCE_KEYS.includes(params.skipResource)) {
    const resKey = params.skipResource;
    const currentMod = Number(houseActor.system.resources?.[resKey]?.modifier ?? 0);
    await houseActor.update({
      [`system.resources.${resKey}.modifier`]: currentMod + 1
    });
    const resLabel = game.i18n.localize(GOT_CONFIG.HOUSE_RESOURCES[resKey].label);
    const content = await foundry.applications.handlebars.renderTemplate(
      "systems/got-rpg/templates/chat/fortune-card.hbs",
      {
        title: game.i18n.localize("GOT.HouseFortune.CardTitle"),
        houseName: houseActor.name,
        skipped: true,
        skippedResourceLabel: resLabel
      }
    );
    return ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor: houseActor }),
      content
    });
  }

  const basePool = Math.max(1, Number(params.pool ?? ctx.pool));
  const bannerDice = Math.max(0, Number(params.bannerHouseDice ?? ctx.bannerHouseDice));
  const bonusDice = Math.max(0, Number(params.bonusDice ?? ctx.bonusDice));
  const dicePenalty = Math.max(0, Number(params.dicePenalty ?? 0));
  const influenceSpend = Math.max(0, Math.floor(Number(params.influenceSpend ?? 0) / 5) * 5);
  const influenceExtraDice = Math.floor(influenceSpend / 5);
  const extraModifier = Number(params.extraModifier ?? 0);
  const totalNumericMod = ctx.totalNumericMod + extraModifier;

  // Main Status test roll (pool + bannerHouseDice as test dice, bonusDice as Stewardship bonus dice)
  const built = buildRollFormula({
    pool: basePool + bannerDice,
    bonusDice,
    dicePenalty,
    rerollOnes: 0,
    modifier: totalNumericMod
  });

  if (!built.valid) {
    ui.notifications?.warn(game.i18n.localize("GOT.Rolls.InvalidPool"));
    return null;
  }

  const rolls = [];
  const mainRoll = await new Roll(built.formula).evaluate();
  rolls.push(mainRoll);

  let grandTotal = mainRoll.total;
  const extraRolls = [];

  // Holding dice (e.g., Godswood: 2d6 - 6)
  for (const hd of ctx.holdingDiceFormulas) {
    try {
      const hRoll = await new Roll(hd.formula).evaluate();
      rolls.push(hRoll);
      grandTotal += hRoll.total;
      extraRolls.push({
        label: hd.name || game.i18n.localize("GOT.HouseFortune.HoldingDice"),
        formula: hd.formula,
        total: hRoll.total,
        signedTotal: fmtSigned(hRoll.total)
      });
    } catch (_err) {
      // Ignore malformed custom dice formulas gracefully
    }
  }

  // Optional Influence spend (+1d6 per 5 Influence spent)
  if (influenceExtraDice > 0) {
    const infFormula = `${influenceExtraDice}d6`;
    const infRoll = await new Roll(infFormula).evaluate();
    rolls.push(infRoll);
    grandTotal += infRoll.total;
    extraRolls.push({
      label: game.i18n.format("GOT.HouseFortune.InfluenceSpentLabel", { spent: influenceSpend }),
      formula: infFormula,
      total: infRoll.total,
      signedTotal: fmtSigned(infRoll.total)
    });

    const curInfMod = Number(houseActor.system.resources?.influence?.modifier ?? 0);
    await houseActor.update({
      "system.resources.influence.modifier": curInfMod - influenceSpend
    });
  }

  const outcome = resolveHouseFortuneOutcome(grandTotal);

  const diceTerm = mainRoll.dice[0];
  const results = (diceTerm?.results ?? []).map((r) => ({
    value: r.result,
    kept: !r.discarded,
    rerolled: Boolean(r.rerolled)
  }));

  const breakdown = [
    { label: game.i18n.localize("GOT.HouseResources.law"), value: fmtSigned(ctx.lawMod) },
    { label: game.i18n.localize("GOT.HouseResources.population"), value: fmtSigned(ctx.populationMod) }
  ];
  if (ctx.holdingsMod !== 0) {
    breakdown.push({ label: game.i18n.localize("GOT.HouseFortune.HoldingsMod"), value: fmtSigned(ctx.holdingsMod) });
  }
  if (ctx.manualMod !== 0) {
    breakdown.push({ label: game.i18n.localize("GOT.HouseFortune.ManualMod"), value: fmtSigned(ctx.manualMod) });
  }
  if (extraModifier !== 0) {
    breakdown.push({ label: game.i18n.localize("GOT.HouseFortune.ExtraMod"), value: fmtSigned(extraModifier) });
  }

  const templateData = {
    title: game.i18n.localize("GOT.HouseFortune.CardTitle"),
    houseName: houseActor.name,
    rollerName: params.rollerName || ctx.rollerName || game.i18n.localize("GOT.HouseFortune.HouseMaxStatus"),
    formula: built.formula,
    results,
    breakdown,
    extraRolls,
    total: grandTotal,
    outcomeKey: outcome.key,
    outcomeTone: outcome.tone,
    outcomeLabel: game.i18n.localize(outcome.label),
    outcomeDescription: game.i18n.localize(outcome.description),
    outcomeEffect: game.i18n.localize(outcome.effect)
  };

  const content = await foundry.applications.handlebars.renderTemplate(
    "systems/got-rpg/templates/chat/fortune-card.hbs",
    templateData
  );

  return ChatMessage.create({
    speaker: ChatMessage.getSpeaker({ actor: houseActor }),
    content,
    rolls
  });
}

/**
 * DialogV2 prompt for configuring and executing a House Fortune roll.
 */
export class HouseFortuneDialogV2 {
  static async prompt(houseActor) {
    const ctx = buildHouseFortuneContextForActor(houseActor);
    const currentInfluence = Number(houseActor.system.resources?.influence?.total ?? 0);
    const maxInfluenceSpend = Math.floor(currentInfluence / 5) * 5;

    const resources = HOUSE_RESOURCE_KEYS.map((key) => ({
      key,
      label: game.i18n.localize(GOT_CONFIG.HOUSE_RESOURCES[key].label)
    }));

    const members = ctx.members.map((m) => ({
      ...m,
      selected: m.id === ctx.rollerId,
      roleLabel: m.role && GOT_CONFIG.HOUSE_ROLES[m.role]
        ? game.i18n.localize(GOT_CONFIG.HOUSE_ROLES[m.role].label)
        : ""
    }));

    const content = await foundry.applications.handlebars.renderTemplate(
      "systems/got-rpg/templates/dialogs/house-fortune-dialog.hbs",
      {
        houseName: houseActor.name,
        pool: ctx.pool,
        bonusDice: ctx.bonusDice,
        bannerHouseDice: ctx.bannerHouseDice,
        maxStatus: ctx.maxStatus,
        lawMod: fmtSigned(ctx.lawMod),
        populationMod: fmtSigned(ctx.populationMod),
        holdingsMod: fmtSigned(ctx.holdingsMod),
        manualMod: fmtSigned(ctx.manualMod),
        totalNumericMod: fmtSigned(ctx.totalNumericMod),
        holdingDiceFormulas: ctx.holdingDiceFormulas,
        maxInfluenceSpend,
        members,
        resources
      }
    );

    const choice = await foundry.applications.api.DialogV2.wait({
      window: {
        title: `${game.i18n.localize("GOT.HouseFortune.DialogTitle")} — ${houseActor.name}`
      },
      content,
      render: (_event, dialog) => {
        const root = dialog.element ?? dialog;
        const memberSelect = root?.querySelector?.('select[name="rollerId"]');
        const poolInput = root?.querySelector?.('input[name="pool"]');
        const bonusInput = root?.querySelector?.('input[name="bonusDice"]');
        if (memberSelect && poolInput && bonusInput) {
          memberSelect.addEventListener("change", () => {
            const opt = memberSelect.selectedOptions?.[0];
            if (!opt) return;
            poolInput.value = opt.dataset.status ?? String(ctx.maxStatus);
            bonusInput.value = opt.dataset.stewardship ?? "0";
          });
        }
      },
      buttons: [
        {
          action: "roll",
          label: game.i18n.localize("GOT.Sheets.House.RollFortune"),
          icon: "fa-solid fa-dice-d6",
          default: true,
          callback: (_event, button) => {
            const form = button.form;
            const memberSelect = form.elements.rollerId;
            const selectedOpt = memberSelect?.selectedOptions?.[0];
            return {
              skipRoll: false,
              rollerName: selectedOpt?.dataset?.name || "",
              pool: Number(form.elements.pool.value ?? ctx.pool),
              bonusDice: Number(form.elements.bonusDice.value ?? 0),
              bannerHouseDice: Number(form.elements.bannerHouseDice.value ?? 0),
              dicePenalty: Number(form.elements.dicePenalty.value ?? 0),
              influenceSpend: Number(form.elements.influenceSpend.value ?? 0),
              extraModifier: Number(form.elements.extraModifier.value ?? 0)
            };
          }
        },
        {
          action: "skip",
          label: game.i18n.localize("GOT.HouseFortune.SkipAndGain"),
          icon: "fa-solid fa-plus",
          callback: (_event, button) => {
            const form = button.form;
            return {
              skipRoll: true,
              skipResource: form.elements.skipResource.value || "wealth"
            };
          }
        }
      ],
      rejectClose: false
    });

    if (!choice) return null;
    return executeHouseFortuneRoll(houseActor, choice);
  }
}
