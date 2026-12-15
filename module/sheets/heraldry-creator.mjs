import { HERALDRY_OPTIONS, buildCoatOfArmsSvg, randomHeraldryConfig } from "./heraldry-svg.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

export class HeraldryCreatorV2 extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    classes: ["got-rpg", "got-heraldry-dialog"],
    position: { width: 520, height: "auto" },
    window: { title: "GOT.Heraldry.Title", resizable: false },
    actions: {
      randomize: HeraldryCreatorV2.#onRandomize,
      chooseFile: HeraldryCreatorV2.#onChooseFile,
      apply: HeraldryCreatorV2.#onApply
    }
  };

  static PARTS = {
    form: {
      template: "systems/got-rpg/templates/dialogs/heraldry-creator.hbs"
    }
  };

  constructor(options = {}) {
    super(options);
    this.actor = options.actor;
    this.config = randomHeraldryConfig();
  }

  async _prepareContext() {
    return {
      svgPreview: buildCoatOfArmsSvg(this.config),
      config: this.config,
      shields: HERALDRY_OPTIONS.shields.map((key) => ({
        key,
        label: game.i18n.localize(`GOT.Heraldry.Shields.${key}`),
        selected: key === this.config.shield
      })),
      divisions: HERALDRY_OPTIONS.divisions.map((key) => ({
        key,
        label: game.i18n.localize(`GOT.Heraldry.Divisions.${key}`),
        selected: key === this.config.division
      })),
      ordinaries: HERALDRY_OPTIONS.ordinaries.map((key) => ({
        key,
        label: game.i18n.localize(`GOT.Heraldry.Ordinaries.${key}`),
        selected: key === this.config.ordinary
      })),
      charges: HERALDRY_OPTIONS.charges.map((key) => ({
        key,
        label: game.i18n.localize(`GOT.Heraldry.Charges.${key}`),
        selected: key === this.config.charge
      })),
      tincturesPrimary: HERALDRY_OPTIONS.tinctures.map((t) => ({
        ...t,
        label: game.i18n.localize(`GOT.Heraldry.Tinctures.${t.key}`),
        selected: t.hex === this.config.primaryColor
      })),
      tincturesSecondary: HERALDRY_OPTIONS.tinctures.map((t) => ({
        ...t,
        label: game.i18n.localize(`GOT.Heraldry.Tinctures.${t.key}`),
        selected: t.hex === this.config.secondaryColor
      })),
      tincturesCharge: HERALDRY_OPTIONS.tinctures.map((t) => ({
        ...t,
        label: game.i18n.localize(`GOT.Heraldry.Tinctures.${t.key}`),
        selected: t.hex === this.config.chargeColor
      }))
    };
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const selects = this.element.querySelectorAll("select[data-heraldry-field]");
    for (const select of selects) {
      select.addEventListener("change", (ev) => {
        const field = ev.currentTarget.dataset.heraldryField;
        this.config[field] = ev.currentTarget.value;
        const preview = this.element.querySelector(".got-heraldry-preview");
        if (preview) preview.innerHTML = buildCoatOfArmsSvg(this.config);
      });
    }
  }

  static #onRandomize() {
    this.config = randomHeraldryConfig();
    this.render();
  }

  static #onChooseFile() {
    const fp = new foundry.applications.apps.FilePicker({
      type: "image",
      current: this.actor?.img ?? "",
      callback: async (path) => {
        if (this.actor) await this.actor.update({ img: path });
        this.close();
      }
    });
    fp.render(true);
  }

  static async #onApply() {
    if (!this.actor) return;
    const svg = buildCoatOfArmsSvg(this.config);
    const dataUri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    await this.actor.update({ img: dataUri });
    this.close();
  }
}
