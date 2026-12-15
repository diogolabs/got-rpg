import { GOT_CONFIG } from "../config.mjs";
import { buildRollFormula } from "../rolls/roll-math.mjs";

export class GotCombat extends Combat {
  async rollInitiative(ids, { updateTurn = true, messageOptions = {} } = {}) {
    const idList = typeof ids === "string" ? [ids] : ids;
    const typeChoice = await this.#promptInitiativeType();
    if (!typeChoice) return this;

    const initDef = GOT_CONFIG.INITIATIVE_TYPES[typeChoice] ?? GOT_CONFIG.INITIATIVE_TYPES.combat;
    const typeLabel = game.i18n.localize(initDef.label);
    const currentId = this.combatant?.id;
    const chatRollMode = game.settings.get("core", "rollMode");

    const updates = [];
    const messages = [];

    for (const [i, id] of idList.entries()) {
      const combatant = this.combatants.get(id);
      if (!combatant?.isOwner) continue;

      const actor = combatant.actor;
      const abilityData = actor?.system?.abilities?.[initDef.ability];
      const pool = typeof abilityData === "number"
        ? abilityData
        : Number(abilityData?.rank ?? 2) + Number(abilityData?.modifier ?? 0);

      let bonusDice = 0;
      if (abilityData && Array.isArray(abilityData.specialties)) {
        const spec = abilityData.specialties.find((s) => s.key === initDef.specialty);
        if (spec) bonusDice += Number(spec.rank ?? 0);
      }

      const built = buildRollFormula({
        pool,
        bonusDice,
        dicePenalty: Number(actor?.system?.penalties?.dicePenalty ?? 0)
      });

      const roll = await new Roll(built.valid ? built.formula : "2d6kh2").evaluate();
      updates.push({ _id: id, initiative: roll.total });

      const messageData = foundry.utils.mergeObject(
        {
          speaker: ChatMessage.getSpeaker({ actor, token: combatant.token, alias: combatant.name }),
          flavor: `${combatant.name} — ${game.i18n.localize("GOT.Encounters.Initiative")} (${typeLabel})`,
          flags: { "core.initiativeRoll": true }
        },
        messageOptions
      );

      const chatData = await roll.toMessage(messageData, { create: false });
      chatData.rollMode = "rollMode" in messageOptions
        ? messageOptions.rollMode
        : combatant.hidden
          ? CONST.DICE_ROLL_MODES.PRIVATE
          : chatRollMode;
      if (i > 0) chatData.sound = null;
      messages.push(chatData);
    }

    if (!updates.length) return this;
    await this.updateEmbeddedDocuments("Combatant", updates);
    if (updateTurn && currentId) {
      await this.update({ turn: this.turns.findIndex((t) => t.id === currentId) });
    }
    await ChatMessage.implementation.create(messages);
    return this;
  }

  async #promptInitiativeType() {
    const options = Object.entries(GOT_CONFIG.INITIATIVE_TYPES)
      .map(([key, def]) => `<option value="${key}">${game.i18n.localize(def.label)}</option>`)
      .join("");

    const content = `<form><div class="form-group"><label>${game.i18n.localize("GOT.Encounters.InitiativeType")}</label><select name="initiativeType">${options}</select></div></form>`;

    return foundry.applications.api.DialogV2.prompt({
      window: { title: game.i18n.localize("GOT.Encounters.Initiative") },
      content,
      ok: {
        label: game.i18n.localize("GOT.UI.Roll"),
        callback: (_event, button) => button.form.elements.initiativeType.value
      },
      rejectClose: false
    });
  }
}
