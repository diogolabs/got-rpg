export const GOT_SETTINGS = {
  UI_THEME: "uiTheme",
  HERALDRY_DIRECTORY: "heraldryDirectory",
  ALLOW_HOUSE_RESET: "allowHouseReset"
};

export const GOT_THEMES = {
  PARCHMENT: "parchment",
  DRAGON: "dragon",
  ROYAL_MARBLE: "royal-marble"
};

/**
 * Applies the selected global Foundry UI theme class on document.body.
 * @param {string} theme
 */
export function applyUiTheme(theme) {
  if (typeof document === "undefined" || !document.body) return;
  const valid = Object.values(GOT_THEMES);
  const resolved = valid.includes(theme) ? theme : GOT_THEMES.PARCHMENT;
  document.body.classList.remove("got-theme-parchment", "got-theme-dragon", "got-theme-royal-marble");
  document.body.classList.add(`got-theme-${resolved}`);
}

/**
 * Registers got-rpg system settings.
 */
export function registerSettings() {
  game.settings.register("got-rpg", GOT_SETTINGS.UI_THEME, {
    name: "GOT.Settings.UiTheme.Name",
    hint: "GOT.Settings.UiTheme.Hint",
    scope: "client",
    config: true,
    type: String,
    choices: {
      [GOT_THEMES.PARCHMENT]: "GOT.Settings.UiTheme.Parchment",
      [GOT_THEMES.DRAGON]: "GOT.Settings.UiTheme.Dragon",
      [GOT_THEMES.ROYAL_MARBLE]: "GOT.Settings.UiTheme.RoyalMarble"
    },
    default: GOT_THEMES.PARCHMENT,
    onChange: (value) => applyUiTheme(value)
  });

  game.settings.register("got-rpg", GOT_SETTINGS.HERALDRY_DIRECTORY, {
    name: "GOT.Settings.HeraldryDirectory.Name",
    hint: "GOT.Settings.HeraldryDirectory.Hint",
    scope: "world",
    config: true,
    type: String,
    default: ""
  });

  game.settings.register("got-rpg", GOT_SETTINGS.ALLOW_HOUSE_RESET, {
    name: "GOT.Settings.AllowHouseReset.Name",
    hint: "GOT.Settings.AllowHouseReset.Hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: false,
    onChange: () => {
      for (const app of foundry.applications?.instances?.values?.() ?? []) {
        if (app?.actor?.type === "house" && app.rendered) {
          app.render();
        }
      }
    }
  });
}
