import {
  DEFAULT_COLORS,
  DIAPER_DEFS,
  GRADIENT_DEFS,
  PATTERN_SIZES
} from "../heraldry/constants.mjs";
import {
  charges,
  chargeSets,
  divisions,
  lines,
  ordinaries,
  patterns,
  positionsSelect,
  shields,
  shieldSets
} from "../heraldry/data-model.mjs";
import { renderCoatOfArmsSvg } from "../heraldry/renderer.mjs";
import { slugifyFilename, svgToPngBlob, uploadCoatOfArmsImage } from "../heraldry/storage.mjs";
import { humanizeKey } from "../heraldry/utils.mjs";
import {
  normalizeLegacyOrArmoriaConfig,
  parseArmoriaImport,
  randomHeraldryConfig
} from "./heraldry-svg.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

const SHIELD_CATEGORIES = Object.keys(shieldSets);
const CHARGE_CATEGORIES = Object.keys(chargeSets);
const ALL_CHARGES = [...new Set(["inescutcheon", ...Object.keys(charges.data)])].sort();
const ALL_PATTERNS = Object.keys(patterns).filter((k) => k !== "semy");
const ALL_ORDINARIES = [...new Set(["bordure", "orle", ...Object.keys(ordinaries.data)])].sort();
const ALL_LINES = Object.keys(lines.data);
const ALL_DIVISIONS = Object.keys(divisions.variants);
const TINCTURE_LIST = Object.entries(DEFAULT_COLORS).map(([key, hex]) => ({
  key,
  hex,
  label: humanizeKey(key)
}));

function parsePatternString(tincture) {
  if (typeof tincture !== "string" || !tincture.includes("-")) {
    return { isPattern: false, pattern: "chequy", t1: "argent", t2: "gules", size: "standard", semyCharge: "fleurDeLis" };
  }
  const [rawPat, t1 = "argent", t2 = "gules", size = "standard"] = tincture.split("-");
  if (rawPat.startsWith("semy_of_")) {
    return { isPattern: true, pattern: "semy", semyCharge: rawPat.slice(8) || "fleurDeLis", t1, t2, size };
  }
  return { isPattern: true, pattern: rawPat, semyCharge: "fleurDeLis", t1, t2, size };
}

function buildPatternString({ pattern, t1, t2, size, semyCharge }) {
  const pat = pattern === "semy" ? `semy_of_${semyCharge || "fleurDeLis"}` : pattern;
  return `${pat}-${t1 || "argent"}-${t2 || "gules"}-${size || "standard"}`;
}

function localizeOrHumanize(prefix, key) {
  const i18nKey = `${prefix}.${key}`;
  if (typeof game !== "undefined" && game?.i18n?.has?.(i18nKey)) {
    return game.i18n.localize(i18nKey);
  }
  return humanizeKey(key);
}

export class HeraldryCreatorV2 extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    classes: ["got-rpg", "got-heraldry-dialog"],
    position: { width: 920, height: 700 },
    window: { title: "GOT.Heraldry.Title", resizable: true },
    actions: {
      switchTab: HeraldryCreatorV2.#onSwitchTab,
      randomize: HeraldryCreatorV2.#onRandomize,
      importArmoria: HeraldryCreatorV2.#onImportArmoria,
      chooseFile: HeraldryCreatorV2.#onChooseFile,
      downloadPng: HeraldryCreatorV2.#onDownloadPng,
      apply: HeraldryCreatorV2.#onApply,
      addOrdinary: HeraldryCreatorV2.#onAddOrdinary,
      removeOrdinary: HeraldryCreatorV2.#onRemoveOrdinary,
      addCharge: HeraldryCreatorV2.#onAddCharge,
      duplicateCharge: HeraldryCreatorV2.#onDuplicateCharge,
      removeCharge: HeraldryCreatorV2.#onRemoveCharge
    }
  };

  static PARTS = {
    form: {
      template: "systems/got-rpg/templates/dialogs/heraldry-creator.hbs",
      scrollable: [".got-heraldry-panel-body"]
    }
  };

  constructor(options = {}) {
    super(options);
    this.actor = options.actor ?? null;
    this.activeTab = "shield";
    this.applyToToken = false;
    this.chargeSearch = "";
    this.chargeCategory = "all";
    this.isSaving = false;

    const saved = this.actor?.system?.heraldry;
    this.coa = saved ? normalizeLegacyOrArmoriaConfig(saved) : randomHeraldryConfig();
  }

  async _prepareContext() {
    const svgPreview = await renderCoatOfArmsSvg(this.coa, { width: 260, height: 260 });
    const fieldPat = parsePatternString(this.coa.t1);
    const hasDivision = Boolean(this.coa.division?.division && this.coa.division.division !== "no");
    const divPat = parsePatternString(this.coa.division?.t);

    const shieldGroups = SHIELD_CATEGORIES.map((cat) => ({
      category: cat,
      label: localizeOrHumanize("GOT.Heraldry.ShieldCategories", cat),
      items: Object.keys(shieldSets[cat] || {})
        .filter((k) => shields.data[k])
        .map((key) => ({
          key,
          label: localizeOrHumanize("GOT.Heraldry.Shields", key),
          selected: key === this.coa.shield
        }))
    }));

    const tinctureOptions = (selectedKey) =>
      TINCTURE_LIST.map((t) => ({
        ...t,
        label: localizeOrHumanize("GOT.Heraldry.Tinctures", t.key),
        selected: t.key === selectedKey
      }));

    const patternOptions = (selectedPat) => [
      ...ALL_PATTERNS.map((key) => ({
        key,
        label: humanizeKey(key),
        selected: key === selectedPat
      })),
      { key: "semy", label: "Semy (Pattern of Charge)", selected: selectedPat === "semy" }
    ];

    const patternSizeOptions = (selectedSize) =>
      PATTERN_SIZES.map((key) => ({
        key,
        label: humanizeKey(key),
        selected: key === selectedSize
      }));

    const lineOptions = (selectedLine) =>
      ALL_LINES.map((key) => ({
        key,
        label: humanizeKey(key),
        selected: key === (selectedLine || "straight")
      }));

    const divisionOptions = [
      { key: "no", label: localizeOrHumanize("GOT.Heraldry.Divisions", "plain"), selected: !hasDivision },
      ...ALL_DIVISIONS.map((key) => ({
        key,
        label: localizeOrHumanize("GOT.Heraldry.Divisions", key),
        selected: hasDivision && key === this.coa.division.division
      }))
    ];

    const gradientOptions = Object.keys(GRADIENT_DEFS).map((key) => ({
      key,
      label: localizeOrHumanize("GOT.Heraldry.Gradients", key),
      selected: key === (this.coa.gradient ?? "backlight")
    }));

    const diaperOptions = Object.keys(DIAPER_DEFS).map((key) => ({
      key,
      label: localizeOrHumanize("GOT.Heraldry.Diapers", key),
      selected: key === (this.coa.diaper ?? "no")
    }));

    const filteredCharges = this.#getFilteredCharges();

    const ordinariesView = (this.coa.ordinaries || []).map((ord, index) => ({
      index,
      ordinary: ord.ordinary,
      t: ord.t || "or",
      stroke: ord.stroke || "",
      divided: ord.divided || "",
      above: Boolean(ord.above),
      ordinaryOptions: ALL_ORDINARIES.map((key) => ({
        key,
        label: localizeOrHumanize("GOT.Heraldry.Ordinaries", key),
        selected: key === ord.ordinary
      })),
      lineOptions: lineOptions(ord.line),
      tinctureOptions: tinctureOptions(ord.t || "or"),
      dividedOptions: this.#buildDividedOptions(ord.divided || "")
    }));

    const chargesView = (this.coa.charges || []).map((ch, index) => {
      const chargeList = filteredCharges.includes(ch.charge)
        ? filteredCharges
        : [ch.charge, ...filteredCharges];
      return {
        index,
        charge: ch.charge,
        p: ch.p || "e",
        size: ch.size ?? 1,
        angle: ch.angle ?? 0,
        x: ch.x ?? 0,
        y: ch.y ?? 0,
        sinister: Boolean(ch.sinister),
        reversed: Boolean(ch.reversed),
        stroke: ch.stroke || "#000000",
        divided: ch.divided || "",
        chargeOptions: chargeList.map((key) => ({
          key,
          label: humanizeKey(key),
          selected: key === ch.charge
        })),
        t1Options: tinctureOptions(ch.t || "or"),
        t2Options: tinctureOptions(ch.t2 || ch.t || "or"),
        t3Options: tinctureOptions(ch.t3 || ch.t || "or"),
        positionOptions: positionsSelect.map((key) => ({
          key,
          label: key,
          selected: key === (ch.p || "e")
        })),
        dividedOptions: this.#buildDividedOptions(ch.divided || "")
      };
    });

    const chargeCategoryOptions = [
      { key: "all", label: localizeOrHumanize("GOT.Heraldry", "AllCategories"), selected: this.chargeCategory === "all" },
      ...CHARGE_CATEGORIES.map((key) => ({
        key,
        label: humanizeKey(key),
        selected: key === this.chargeCategory
      }))
    ];

    return {
      svgPreview,
      activeTab: this.activeTab,
      isShieldTab: this.activeTab === "shield",
      isFieldTab: this.activeTab === "field",
      isOrdinariesTab: this.activeTab === "ordinaries",
      isChargesTab: this.activeTab === "charges",
      coa: this.coa,
      applyToToken: this.applyToToken,
      isSaving: this.isSaving,
      shieldGroups,
      gradientOptions,
      diaperOptions,
      borderColor: this.coa.border ?? "#333333",
      borderWidth: this.coa.borderWidth ?? 1,
      zoom: this.coa.zoom ?? 1,
      fieldMode: fieldPat.isPattern ? "pattern" : "solid",
      fieldIsPattern: fieldPat.isPattern,
      fieldSolidOptions: tinctureOptions(fieldPat.isPattern ? "gules" : this.coa.t1),
      fieldPatOptions: patternOptions(fieldPat.pattern),
      fieldPatT1Options: tinctureOptions(fieldPat.t1),
      fieldPatT2Options: tinctureOptions(fieldPat.t2),
      fieldPatSizeOptions: patternSizeOptions(fieldPat.size),
      fieldPatIsSemy: fieldPat.pattern === "semy",
      fieldPatSemyOptions: ALL_CHARGES.map((key) => ({
        key,
        label: humanizeKey(key),
        selected: key === fieldPat.semyCharge
      })),
      hasDivision,
      divisionOptions,
      divisionLineOptions: lineOptions(this.coa.division?.line),
      divisionIsPattern: divPat.isPattern,
      divisionSolidOptions: tinctureOptions(divPat.isPattern ? "or" : this.coa.division?.t || "or"),
      divisionPatOptions: patternOptions(divPat.pattern),
      divisionPatT1Options: tinctureOptions(divPat.t1),
      divisionPatT2Options: tinctureOptions(divPat.t2),
      divisionPatSizeOptions: patternSizeOptions(divPat.size),
      ordinaries: ordinariesView,
      charges: chargesView,
      chargeSearch: this.chargeSearch,
      chargeCategoryOptions,
      chargeCount: filteredCharges.length
    };
  }

  #getFilteredCharges() {
    let list =
      this.chargeCategory === "all"
        ? ALL_CHARGES
        : Object.keys(chargeSets[this.chargeCategory] || {}).sort();
    const q = this.chargeSearch.trim().toLowerCase();
    if (q) {
      list = list.filter((k) => k.toLowerCase().includes(q) || humanizeKey(k).toLowerCase().includes(q));
    }
    return list;
  }

  #buildDividedOptions(selected) {
    return [
      { key: "", label: localizeOrHumanize("GOT.Heraldry.DividedModes", "overall"), selected: selected === "" },
      { key: "field", label: localizeOrHumanize("GOT.Heraldry.DividedModes", "field"), selected: selected === "field" },
      { key: "division", label: localizeOrHumanize("GOT.Heraldry.DividedModes", "division"), selected: selected === "division" },
      { key: "counter", label: localizeOrHumanize("GOT.Heraldry.DividedModes", "counter"), selected: selected === "counter" }
    ];
  }

  _onRender(context, options) {
    super._onRender(context, options);
    const root = this.element;
    if (!root) return;

    // Bind reactive inputs
    for (const el of root.querySelectorAll("[data-coa-bind]")) {
      const eventName = el.type === "range" || el.type === "color" ? "input" : "change";
      el.addEventListener(eventName, (ev) => this.#onFieldChange(ev.currentTarget));
    }

    // Charge search & category filter
    const searchInput = root.querySelector("[data-charge-search]");
    if (searchInput) {
      searchInput.addEventListener("input", (ev) => {
        this.chargeSearch = ev.currentTarget.value;
        this.#refreshChargeSelects();
      });
    }
    const catSelect = root.querySelector("[data-charge-category]");
    if (catSelect) {
      catSelect.addEventListener("change", (ev) => {
        this.chargeCategory = ev.currentTarget.value;
        this.#refreshChargeSelects();
      });
    }

    // Apply to token checkbox
    const tokenToggle = root.querySelector("[data-apply-token]");
    if (tokenToggle) {
      tokenToggle.addEventListener("change", (ev) => {
        this.applyToToken = Boolean(ev.currentTarget.checked);
      });
    }
  }

  #refreshChargeSelects() {
    const filtered = this.#getFilteredCharges();
    const countEl = this.element?.querySelector(".got-heraldry-charge-count");
    if (countEl) countEl.textContent = `(${filtered.length})`;

    for (const select of this.element?.querySelectorAll('select[data-coa-bind="charge.charge"]') ?? []) {
      const current = select.value;
      const list = filtered.includes(current) ? filtered : [current, ...filtered];
      select.innerHTML = list
        .map((k) => `<option value="${k}"${k === current ? " selected" : ""}>${humanizeKey(k)}</option>`)
        .join("");
    }
  }

  async #updatePreview() {
    const preview = this.element?.querySelector(".got-heraldry-preview");
    if (!preview) return;
    preview.innerHTML = await renderCoatOfArmsSvg(this.coa, { width: 260, height: 260 });
  }

  async #onFieldChange(el) {
    const bind = el.dataset.coaBind;
    const idx = el.dataset.index !== undefined ? Number(el.dataset.index) : -1;
    const val = el.type === "checkbox" ? el.checked : el.value;
    let needsFullRender = false;

    switch (bind) {
      case "shield":
        this.coa.shield = val;
        break;
      case "gradient":
        this.coa.gradient = val;
        break;
      case "diaper":
        this.coa.diaper = val;
        break;
      case "border":
        this.coa.border = val;
        break;
      case "borderWidth":
        this.coa.borderWidth = Number(val);
        break;
      case "zoom":
        this.coa.zoom = Number(val);
        break;
      case "field.mode": {
        if (val === "pattern") {
          this.coa.t1 = buildPatternString({ pattern: "chequy", t1: "argent", t2: "gules", size: "standard" });
        } else {
          const parsed = parsePatternString(this.coa.t1);
          this.coa.t1 = parsed.t1 || "gules";
        }
        needsFullRender = true;
        break;
      }
      case "field.solid":
        this.coa.t1 = val;
        break;
      case "field.pattern":
      case "field.patT1":
      case "field.patT2":
      case "field.patSize":
      case "field.semyCharge": {
        const cur = parsePatternString(this.coa.t1);
        if (bind === "field.pattern") {
          cur.pattern = val;
          needsFullRender = true;
        } else if (bind === "field.patT1") cur.t1 = val;
        else if (bind === "field.patT2") cur.t2 = val;
        else if (bind === "field.patSize") cur.size = val;
        else if (bind === "field.semyCharge") cur.semyCharge = val;
        this.coa.t1 = buildPatternString(cur);
        break;
      }
      case "division.type": {
        if (val === "no") {
          delete this.coa.division;
        } else {
          this.coa.division = {
            division: val,
            t: this.coa.division?.t || "or",
            line: this.coa.division?.line || "straight"
          };
        }
        needsFullRender = true;
        break;
      }
      case "division.line":
        if (this.coa.division) this.coa.division.line = val;
        break;
      case "division.mode": {
        if (!this.coa.division) break;
        if (val === "pattern") {
          this.coa.division.t = buildPatternString({ pattern: "barry", t1: "or", t2: "sable", size: "standard" });
        } else {
          const parsed = parsePatternString(this.coa.division.t);
          this.coa.division.t = parsed.t1 || "or";
        }
        needsFullRender = true;
        break;
      }
      case "division.solid":
        if (this.coa.division) this.coa.division.t = val;
        break;
      case "division.pattern":
      case "division.patT1":
      case "division.patT2":
      case "division.patSize": {
        if (!this.coa.division) break;
        const cur = parsePatternString(this.coa.division.t);
        if (bind === "division.pattern") cur.pattern = val;
        else if (bind === "division.patT1") cur.t1 = val;
        else if (bind === "division.patT2") cur.t2 = val;
        else if (bind === "division.patSize") cur.size = val;
        this.coa.division.t = buildPatternString(cur);
        break;
      }
      case "ordinary.ordinary":
        if (this.coa.ordinaries?.[idx]) this.coa.ordinaries[idx].ordinary = val;
        break;
      case "ordinary.line":
        if (this.coa.ordinaries?.[idx]) this.coa.ordinaries[idx].line = val;
        break;
      case "ordinary.t":
        if (this.coa.ordinaries?.[idx]) this.coa.ordinaries[idx].t = val;
        break;
      case "ordinary.divided":
        if (this.coa.ordinaries?.[idx]) {
          if (val) this.coa.ordinaries[idx].divided = val;
          else delete this.coa.ordinaries[idx].divided;
        }
        break;
      case "ordinary.above":
        if (this.coa.ordinaries?.[idx]) this.coa.ordinaries[idx].above = Boolean(val);
        break;
      case "charge.charge":
        if (this.coa.charges?.[idx]) this.coa.charges[idx].charge = val;
        break;
      case "charge.t":
        if (this.coa.charges?.[idx]) this.coa.charges[idx].t = val;
        break;
      case "charge.t2":
        if (this.coa.charges?.[idx]) this.coa.charges[idx].t2 = val;
        break;
      case "charge.t3":
        if (this.coa.charges?.[idx]) this.coa.charges[idx].t3 = val;
        break;
      case "charge.stroke":
        if (this.coa.charges?.[idx]) this.coa.charges[idx].stroke = val;
        break;
      case "charge.p":
        if (this.coa.charges?.[idx]) this.coa.charges[idx].p = val;
        break;
      case "charge.size":
        if (this.coa.charges?.[idx]) this.coa.charges[idx].size = Number(val);
        break;
      case "charge.angle":
        if (this.coa.charges?.[idx]) this.coa.charges[idx].angle = Number(val);
        break;
      case "charge.x":
        if (this.coa.charges?.[idx]) this.coa.charges[idx].x = Number(val);
        break;
      case "charge.y":
        if (this.coa.charges?.[idx]) this.coa.charges[idx].y = Number(val);
        break;
      case "charge.sinister":
        if (this.coa.charges?.[idx]) this.coa.charges[idx].sinister = Boolean(val);
        break;
      case "charge.reversed":
        if (this.coa.charges?.[idx]) this.coa.charges[idx].reversed = Boolean(val);
        break;
      case "charge.divided":
        if (this.coa.charges?.[idx]) {
          if (val) this.coa.charges[idx].divided = val;
          else delete this.coa.charges[idx].divided;
        }
        break;
    }

    if (needsFullRender) {
      await this.render();
    } else {
      await this.#updatePreview();
    }
  }

  static #onSwitchTab(_event, target) {
    const tab = target.dataset.tab;
    if (tab && tab !== this.activeTab) {
      this.activeTab = tab;
      this.render();
    }
  }

  static #onRandomize() {
    const keepShield = this.coa.shield;
    this.coa = randomHeraldryConfig();
    if (keepShield) this.coa.shield = keepShield;
    this.render();
  }

  static async #onImportArmoria() {
    const content = `
      <div class="got-heraldry-import-dialog" style="display:flex;flex-direction:column;gap:8px;">
        <p style="margin:0;font-size:12px;">${game.i18n.localize("GOT.Heraldry.ImportHint")}</p>
        <input type="file" name="armoriaFile" accept=".json,application/json" />
        <textarea name="armoriaText" rows="5" placeholder="${game.i18n.localize("GOT.Heraldry.ImportPlaceholder")}" style="width:100%;font-family:monospace;font-size:11px;"></textarea>
      </div>
    `;

    const result = await foundry.applications.api.DialogV2.prompt({
      window: { title: game.i18n.localize("GOT.Heraldry.ImportTitle") },
      content,
      ok: {
        label: game.i18n.localize("GOT.Heraldry.ImportArmoria"),
        callback: async (_event, button) => {
          const form = button.form;
          const fileInput = form?.querySelector('input[name="armoriaFile"]');
          const textArea = form?.querySelector('textarea[name="armoriaText"]');
          if (fileInput?.files?.length) {
            return await fileInput.files[0].text();
          }
          return textArea?.value ?? "";
        }
      },
      rejectClose: false
    });

    if (!result) return;
    try {
      this.coa = parseArmoriaImport(result);
      await this.render();
      ui.notifications?.info(game.i18n.localize("GOT.Heraldry.ImportSuccess"));
    } catch (err) {
      console.warn("got-rpg | Invalid Armoria import:", err);
      ui.notifications?.error(game.i18n.localize("GOT.Heraldry.ImportError"));
    }
  }

  static #onAddOrdinary() {
    if (!Array.isArray(this.coa.ordinaries)) this.coa.ordinaries = [];
    this.coa.ordinaries.push({ ordinary: "fess", t: "or", line: "straight" });
    this.render();
  }

  static #onRemoveOrdinary(_event, target) {
    const idx = Number(target.dataset.index);
    if (Array.isArray(this.coa.ordinaries) && idx >= 0) {
      this.coa.ordinaries.splice(idx, 1);
      this.render();
    }
  }

  static #onAddCharge() {
    if (!Array.isArray(this.coa.charges)) this.coa.charges = [];
    this.coa.charges.push({
      charge: "wolfRampant",
      t: "argent",
      t2: "gules",
      t3: "or",
      p: "e",
      size: 1.5,
      stroke: "#000000"
    });
    this.render();
  }

  static #onDuplicateCharge(_event, target) {
    const idx = Number(target.dataset.index);
    if (Array.isArray(this.coa.charges) && this.coa.charges[idx]) {
      const copy = structuredClone(this.coa.charges[idx]);
      this.coa.charges.splice(idx + 1, 0, copy);
      this.render();
    }
  }

  static #onRemoveCharge(_event, target) {
    const idx = Number(target.dataset.index);
    if (Array.isArray(this.coa.charges) && idx >= 0) {
      this.coa.charges.splice(idx, 1);
      this.render();
    }
  }

  static #onChooseFile() {
    const FilePickerImpl = foundry.applications.apps.FilePicker?.implementation ?? foundry.applications.apps.FilePicker;
    const fp = new FilePickerImpl({
      type: "image",
      current: this.actor?.img ?? "",
      callback: async (path) => {
        if (this.actor) {
          const updateData = { img: path };
          if (this.applyToToken) updateData["prototypeToken.texture.src"] = path;
          await this.actor.update(updateData);
        }
        this.close();
      }
    });
    fp.render(true);
  }

  static async #onDownloadPng() {
    try {
      const svg = await renderCoatOfArmsSvg(this.coa, { width: 512, height: 512 });
      const blob = await svgToPngBlob(svg, 512);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.download = `${slugifyFilename(this.actor?.name ?? "coat-of-arms")}.png`;
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      ui.notifications?.error(String(err?.message ?? err));
    }
  }

  static async #onApply() {
    if (!this.actor || this.isSaving) return;
    this.isSaving = true;
    try {
      const svg = await renderCoatOfArmsSvg(this.coa, { width: 512, height: 512 });
      const result = await uploadCoatOfArmsImage(svg, { actor: this.actor, size: 512 });

      const updateData = {
        img: result.path,
        "system.heraldry": JSON.stringify(this.coa)
      };
      if (this.applyToToken) {
        updateData["prototypeToken.texture.src"] = result.path;
      }

      await this.actor.update(updateData);

      if (result.uploaded) {
        ui.notifications?.info(game.i18n.localize("GOT.Heraldry.SavedUploaded"));
      } else {
        ui.notifications?.warn(game.i18n.localize("GOT.Heraldry.SavedFallback"));
      }
      this.close();
    } catch (err) {
      console.error("got-rpg | Failed to apply coat of arms:", err);
      ui.notifications?.error(String(err?.message ?? err));
    } finally {
      this.isSaving = false;
    }
  }
}
