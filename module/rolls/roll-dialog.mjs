import { GOT_CONFIG } from "../config.mjs";

export class RollDialogV2 {
  static async prompt({ title, pool, bonusDice, dicePenalty, rerollOnes, modifier, difficulty }) {
    const difficulties = Object.entries(GOT_CONFIG.DIFFICULTIES).map(([key, def]) => ({
      key,
      value: def.value,
      label: game.i18n.localize(def.label),
      selected: def.value === Number(difficulty)
    }));

    const content = await foundry.applications.handlebars.renderTemplate(
      "systems/got-rpg/templates/dialogs/roll-dialog.hbs",
      { pool, bonusDice, dicePenalty, rerollOnes, modifier, difficulty, difficulties }
    );

    return foundry.applications.api.DialogV2.prompt({
      window: { title: `${game.i18n.localize("GOT.UI.Roll")}: ${title}` },
      content,
      render: (_event, dialog) => {
        const root = dialog.element ?? dialog;
        const preset = root?.querySelector?.('select[name="difficultyPreset"]');
        const diffInput = root?.querySelector?.('input[name="difficulty"]');
        if (preset && diffInput) {
          preset.addEventListener("change", () => {
            diffInput.value = preset.value;
          });
        }
      },
      ok: {
        label: game.i18n.localize("GOT.UI.Roll"),
        callback: (_event, button) => {
          const form = button.form;
          return {
            pool: Number(form.elements.pool.value ?? 2),
            bonusDice: Number(form.elements.bonusDice.value ?? 0),
            dicePenalty: Number(form.elements.dicePenalty.value ?? 0),
            rerollOnes: form.elements.rerollOnes.checked ? 1 : 0,
            modifier: Number(form.elements.modifier.value ?? 0),
            difficulty: Number(form.elements.difficulty.value ?? 9)
          };
        }
      },
      rejectClose: false
    });
  }
}
