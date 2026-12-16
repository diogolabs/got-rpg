export const GOT_SETTINGS = {
  UI_THEME: "uiTheme"
};

export const GOT_THEMES = {
  PARCHMENT: "parchment",
  DRAGON: "dragon"
};

/**
 * Applies the selected global Foundry UI theme class on document.body.
 * @param {string} theme
 */
export function applyUiTheme(theme) {
  if (typeof document === "undefined" || !document.body) return;
  const resolved = theme === GOT_THEMES.DRAGON ? GOT_THEMES.DRAGON : GOT_THEMES.PARCHMENT;
  document.body.classList.remove("got-theme-marble", "got-theme-parchment", "got-theme-dragon");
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
      [GOT_THEMES.DRAGON]: "GOT.Settings.UiTheme.Dragon"
    },
    default: GOT_THEMES.PARCHMENT,
    onChange: (value) => applyUiTheme(value)
  });
}
