import { buildRollFormula, computeDegreesOfSuccess } from "./roll-math.mjs";

export class GotRoll {
  constructor(title, params = {}) {
    this.title = title;
    this.params = {
      pool: Number(params.pool ?? 2),
      bonusDice: Number(params.bonusDice ?? 0),
      dicePenalty: Number(params.dicePenalty ?? 0),
      rerollOnes: Number(params.rerollOnes ?? 0),
      modifier: Number(params.modifier ?? 0),
      difficulty: Number(params.difficulty ?? 9)
    };
  }

  async execute(actor) {
    const built = buildRollFormula(this.params);
    if (!built.valid) {
      ui.notifications.warn(game.i18n.localize("GOT.Rolls.InvalidPool"));
      return null;
    }

    const roll = await new Roll(built.formula).evaluate();
    const dos = computeDegreesOfSuccess(roll.total, this.params.difficulty);

    const diceTerm = roll.dice[0];
    const results = (diceTerm?.results ?? []).map((r) => ({
      value: r.result,
      kept: !r.discarded,
      rerolled: Boolean(r.rerolled)
    }));

    const templateData = {
      title: this.title,
      actorName: actor?.name ?? "",
      formula: built.formula,
      total: roll.total,
      difficulty: this.params.difficulty,
      success: dos.success,
      degrees: dos.degrees,
      degreeLabel: game.i18n.localize(dos.labelKey),
      results
    };

    const content = await foundry.applications.handlebars.renderTemplate(
      "systems/got-rpg/templates/chat/roll-card.hbs",
      templateData
    );

    return ChatMessage.create({
      speaker: ChatMessage.getSpeaker({ actor }),
      content,
      rolls: [roll]
    });
  }
}
