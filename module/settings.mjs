export const GOT_SETTINGS = {
  MARBLE_THEME: "marbleTheme"
};

/**
 * Applies or removes the global Foundry Marble & Gold theme class on document.body.
 * @param {boolean} enabled
 */
export function applyMarbleTheme(enabled) {
  if (typeof document === "undefined" || !document.body) return;
  document.body.classList.toggle("got-theme-marble", Boolean(enabled));
}

/**
 * Registers got-rpg system settings.
 */
export function registerSettings() {
  game.settings.register("got-rpg", GOT_SETTINGS.MARBLE_THEME, {
    name: "GOT.Settings.MarbleTheme.Name",
    hint: "GOT.Settings.MarbleTheme.Hint",
    scope: "client",
    config: true,
    type: Boolean,
    default: true,
    onChange: (value) => applyMarbleTheme(value)
  });
}
