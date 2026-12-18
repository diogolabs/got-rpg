import { GOT_CONFIG } from "../config.mjs";
import { GOT_SETTINGS } from "../settings.mjs";
import { renderCoatOfArmsSvg } from "../heraldry/renderer.mjs";
import { uploadCoatOfArmsImage } from "../heraldry/storage.mjs";
import { randomHeraldryConfig } from "./heraldry-svg.mjs";
import {
  HOUSE_FOUNDINGS,
  HOUSE_HISTORICAL_EVENTS,
  HOUSE_HOLDING_CATALOG,
  HOUSE_REALMS,
  HOUSE_RESOURCE_KEYS,
  SAMPLE_MOTTO_KEYS,
  generateHouseName,
  generateRandomHouseData,
  getInfluenceMaxStatus,
  getNextYoungerFounding,
  getResourceRatingKey,
  isHouseBlank,
  resolveFoundingByRoll,
  resolveHistoricalEventByRoll,
  resolveRealmByRoll,
  rollEventModifiers
} from "../house/house-rules.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/**
 * Checks if the House Creator / initial resource roller can run on this house actor.
 * Blank houses always allow it; edited houses only allow it when the GM enables allowHouseReset.
 * @param {Actor} actor
 * @returns {boolean}
 */
export function canRunHouseCreator(actor) {
  if (!actor || actor.type !== "house") return false;
  if (isHouseBlank(actor)) return true;
  try {
    return Boolean(game.settings?.get?.("got-rpg", GOT_SETTINGS.ALLOW_HOUSE_RESET));
  } catch (_err) {
    return false;
  }
}

/**
 * Evaluates a Foundry Roll formula safely and returns its numeric total.
 * @param {string} formula
 * @returns {Promise<number>}
 */
async function rollFoundryTotal(formula) {
  const r = await new Roll(formula).evaluate();
  return Number(r.total ?? 0);
}

/**
 * Generates and applies an Armoria procedural coat of arms to a House actor.
 * @param {Actor} actor
 */
async function applyRandomArmoriaHeraldry(actor) {
  try {
    const coa = randomHeraldryConfig();
    const svg = await renderCoatOfArmsSvg(coa, { width: 512, height: 512 });
    const result = await uploadCoatOfArmsImage(svg, { actor, size: 512 });
    await actor.update({
      img: result.path,
      "system.heraldry": JSON.stringify(coa)
    });
  } catch (err) {
    console.warn("got-rpg | Could not generate random Armoria heraldry:", err);
  }
}

/**
 * Builds embedded Item creation data for a generated event entry.
 * @param {object} evt
 */
function buildEventItemData(evt) {
  const name = game.i18n.localize(evt.label);
  const desc = game.i18n.localize(evt.description);
  const originText = evt.isOrigin
    ? `<p><strong>${game.i18n.localize("GOT.HouseCreator.OriginLabel")}:</strong> ${game.i18n.localize(evt.origin)}</p>`
    : "";
  return {
    name: evt.isOrigin ? `${name} (${game.i18n.localize("GOT.HouseCreator.OriginBadge")})` : name,
    type: "event",
    system: {
      description: `<p>${desc}</p>${originText}`,
      modifiers: { ...evt.modifiers }
    }
  };
}

/**
 * Automated step-by-step House Creator (Chapter 6: House & Lands).
 */
export class HouseCreatorV2 extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    classes: ["got-rpg", "got-house-creator-dialog"],
    position: { width: 860, height: 720 },
    window: { title: "GOT.HouseCreator.Title", resizable: true },
    actions: {
      switchStep: HouseCreatorV2.#onSwitchStep,
      rollRealm: HouseCreatorV2.#onRollRealm,
      rollAllResources: HouseCreatorV2.#onRollAllResources,
      rollSingleResource: HouseCreatorV2.#onRollSingleResource,
      addPlayerRoll: HouseCreatorV2.#onAddPlayerRoll,
      clearPlayerRolls: HouseCreatorV2.#onClearPlayerRolls,
      rollFounding: HouseCreatorV2.#onRollFounding,
      rollEvents: HouseCreatorV2.#onRollEvents,
      addHolding: HouseCreatorV2.#onAddHolding,
      removeHolding: HouseCreatorV2.#onRemoveHolding,
      randomName: HouseCreatorV2.#onRandomName,
      randomMotto: HouseCreatorV2.#onRandomMotto,
      randomizeAll: HouseCreatorV2.#onRandomizeAll,
      applyHouse: HouseCreatorV2.#onApplyHouse
    }
  };

  static PARTS = {
    form: {
      template: "systems/got-rpg/templates/dialogs/house-creator.hbs",
      scrollable: [".got-hc-body"]
    }
  };

  constructor(options = {}) {
    super(options);
    this.actor = options.actor ?? null;
    this.activeStep = "realm";
    this.isSaving = false;

    const initialName = this.actor?.name || generateHouseName();
    this.state = {
      name: initialName,
      mode: options.mode === "minor" ? "minor" : "normal",
      liegeHouseId: options.liegeHouse?.id ?? "",
      realmKey: options.liegeHouse?.system?.realmKey || "north",
      realmRoll: null,
      liege: "",
      rawRolls: Object.fromEntries(HOUSE_RESOURCE_KEYS.map((k) => [k, 0])),
      playerMods: Object.fromEntries(HOUSE_RESOURCE_KEYS.map((k) => [k, 0])),
      playerCounts: Object.fromEntries(HOUSE_RESOURCE_KEYS.map((k) => [k, 0])),
      foundingKey: "traditional",
      foundingRoll: null,
      eventCount: 0,
      events: [],
      holdings: [],
      motto: "",
      generateHeraldry: true,
      selectedDefense: "hall",
      selectedInfluence: "firstHeir",
      selectedTerrain: "plains",
      selectedFeature: "",
      selectedPower: "trainedGarrison",
      selectedWealth: "maester"
    };

    this.#syncLiegeFromRealm();
  }

  #syncLiegeFromRealm() {
    if (this.state.mode === "minor" && this.state.liegeHouseId) {
      const liegeActor = game.actors?.get(this.state.liegeHouseId);
      if (liegeActor) {
        this.state.liege = liegeActor.name;
        if (liegeActor.system?.realmKey && liegeActor.system.realmKey in HOUSE_REALMS) {
          this.state.realmKey = liegeActor.system.realmKey;
        }
        return;
      }
    }
    const realm = HOUSE_REALMS[this.state.realmKey];
    if (realm) {
      this.state.liege = game.i18n.localize(realm.liege);
    }
  }

  #computeResourceTotals() {
    const realm = HOUSE_REALMS[this.state.realmKey] ?? HOUSE_REALMS.north;
    const liegeActor = this.state.mode === "minor" && this.state.liegeHouseId
      ? game.actors?.get(this.state.liegeHouseId)
      : null;
    const liegeInfCap = liegeActor ? Number(liegeActor.system?.resources?.influence?.total ?? 0) : null;

    const rows = {};
    for (const key of HOUSE_RESOURCE_KEYS) {
      const raw = Number(this.state.rawRolls[key] ?? 0);
      const realmMod = Number(realm.modifiers[key] ?? 0);
      const playerMod = Number(this.state.playerMods[key] ?? 0);
      let starting = raw > 0 ? Math.max(1, raw + realmMod) + playerMod : 0;
      if (key === "influence" && liegeInfCap !== null && liegeInfCap > 0 && starting > 0) {
        starting = Math.min(starting, liegeInfCap);
      }

      let eventMod = 0;
      for (const evt of this.state.events) {
        eventMod += Number(evt.modifiers?.[key] ?? 0);
      }

      const finalTotal = Math.max(0, starting + eventMod);
      let allocated = 0;
      for (const h of this.state.holdings) {
        if (h.resource === key) allocated += Number(h.investment ?? 0);
      }

      rows[key] = {
        key,
        label: game.i18n.localize(GOT_CONFIG.HOUSE_RESOURCES[key].label),
        raw,
        realmMod,
        realmModFmt: realmMod >= 0 ? `+${realmMod}` : `${realmMod}`,
        playerMod,
        playerModFmt: playerMod > 0 ? `+${playerMod}` : "0",
        playerCount: Number(this.state.playerCounts[key] ?? 0),
        canAddPlayerRoll: Number(this.state.playerCounts[key] ?? 0) < 2,
        starting,
        eventMod,
        eventModFmt: eventMod > 0 ? `+${eventMod}` : `${eventMod}`,
        finalTotal,
        allocated,
        remaining: finalTotal - allocated,
        isOverBudget: (finalTotal - allocated) < 0,
        ratingLabel: game.i18n.localize(getResourceRatingKey(key, finalTotal))
      };
    }
    return rows;
  }

  async _prepareContext() {
    const realm = HOUSE_REALMS[this.state.realmKey] ?? HOUSE_REALMS.north;
    const resourceMap = this.#computeResourceTotals();
    const resources = HOUSE_RESOURCE_KEYS.map((k) => resourceMap[k]);

    const realms = Object.values(HOUSE_REALMS).map((r) => ({
      key: r.key,
      label: game.i18n.localize(r.label),
      liege: game.i18n.localize(r.liege),
      rollRange: r.rollMin === r.rollMax ? `${r.rollMin}` : `${r.rollMin}–${r.rollMax}`,
      selected: r.key === this.state.realmKey
    }));

    const foundings = Object.values(HOUSE_FOUNDINGS).map((f) => ({
      key: f.key,
      label: game.i18n.localize(f.label),
      era: game.i18n.localize(f.era),
      eventFormula: f.eventMod === 0 ? "1d6" : (f.eventMod > 0 ? `1d6 + ${f.eventMod}` : `1d6 – ${Math.abs(f.eventMod)}`),
      selected: f.key === this.state.foundingKey
    }));

    const houseActors = (game.actors?.contents ?? [])
      .filter((a) => a.type === "house" && a.id !== this.actor?.id)
      .map((a) => ({
        id: a.id,
        name: a.name,
        selected: a.id === this.state.liegeHouseId
      }));

    const eventsView = this.state.events.map((evt, idx) => {
      const modsSummary = HOUSE_RESOURCE_KEYS
        .filter((k) => Number(evt.modifiers?.[k] ?? 0) !== 0)
        .map((k) => {
          const val = Number(evt.modifiers[k]);
          return `${game.i18n.localize(GOT_CONFIG.HOUSE_RESOURCES[k].label)} ${val >= 0 ? `+${val}` : val}`;
        })
        .join(", ");
      return {
        ...evt,
        idx,
        name: game.i18n.localize(evt.label),
        desc: game.i18n.localize(evt.description),
        originText: game.i18n.localize(evt.origin),
        modsSummary: modsSummary || "—"
      };
    });

    const allowedTerrains = HOUSE_HOLDING_CATALOG.landsTerrains
      .filter((t) => realm.terrains.includes(t.key))
      .map((t) => ({
        ...t,
        label: game.i18n.localize(t.label),
        selected: t.key === this.state.selectedTerrain
      }));

    const allowedFeatures = HOUSE_HOLDING_CATALOG.landsFeatures
      .filter((f) => realm.features.includes(f.category))
      .map((f) => ({
        ...f,
        label: game.i18n.localize(f.label),
        selected: f.key === this.state.selectedFeature
      }));

    const defenseOptions = HOUSE_HOLDING_CATALOG.defense.map((h) => ({
      ...h,
      label: game.i18n.localize(h.label),
      selected: h.key === this.state.selectedDefense
    }));
    const influenceOptions = HOUSE_HOLDING_CATALOG.influence.map((h) => ({
      ...h,
      label: game.i18n.localize(h.label),
      selected: h.key === this.state.selectedInfluence
    }));
    const powerOptions = HOUSE_HOLDING_CATALOG.power.map((h) => ({
      ...h,
      label: game.i18n.localize(h.label),
      selected: h.key === this.state.selectedPower
    }));
    const wealthOptions = HOUSE_HOLDING_CATALOG.wealth
      .filter((h) => !h.realmOnly || h.realmOnly === this.state.realmKey)
      .map((h) => ({
        ...h,
        label: game.i18n.localize(h.label),
        selected: h.key === this.state.selectedWealth
      }));

    const holdingsView = this.state.holdings.map((h, index) => ({
      ...h,
      index,
      resourceLabel: game.i18n.localize(GOT_CONFIG.HOUSE_RESOURCES[h.resource].label)
    }));

    const isResetting = Boolean(this.actor && !isHouseBlank(this.actor));
    const maxLordStatus = getInfluenceMaxStatus(resourceMap.influence.finalTotal);

    return {
      activeStep: this.activeStep,
      isStepRealm: this.activeStep === "realm",
      isStepResources: this.activeStep === "resources",
      isStepHistory: this.activeStep === "history",
      isStepHoldings: this.activeStep === "holdings",
      state: this.state,
      diceLabel: this.state.mode === "minor" ? "5d6" : "7d6",
      isMinor: this.state.mode === "minor",
      realms,
      foundings,
      houseActors,
      resources,
      maxLordStatus,
      events: eventsView,
      holdings: holdingsView,
      defenseOptions,
      influenceOptions,
      allowedTerrains,
      allowedFeatures,
      powerOptions,
      wealthOptions,
      hasActor: Boolean(this.actor),
      isResetting
    };
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    const root = this.element;
    if (!root) return;

    const bind = (selector, handler) => {
      const el = root.querySelector(selector);
      if (el) el.addEventListener("change", handler);
    };

    bind('input[name="houseName"]', (e) => { this.state.name = e.target.value; });
    bind('input[name="liege"]', (e) => { this.state.liege = e.target.value; });
    bind('textarea[name="motto"]', (e) => { this.state.motto = e.target.value; });
    bind('input[name="generateHeraldry"]', (e) => { this.state.generateHeraldry = e.target.checked; });

    bind('select[name="mode"]', (e) => {
      this.state.mode = e.target.value === "minor" ? "minor" : "normal";
      this.#syncLiegeFromRealm();
      this.render();
    });

    bind('select[name="liegeHouseId"]', (e) => {
      this.state.liegeHouseId = e.target.value;
      const liegeActor = game.actors?.get(this.state.liegeHouseId);
      if (liegeActor?.system?.founding) {
        this.state.foundingKey = getNextYoungerFounding(liegeActor.system.founding).key;
      }
      this.#syncLiegeFromRealm();
      this.render();
    });

    bind('select[name="realmKey"]', (e) => {
      this.state.realmKey = e.target.value;
      this.state.realmRoll = null;
      this.#syncLiegeFromRealm();
      this.render();
    });

    bind('select[name="foundingKey"]', (e) => {
      this.state.foundingKey = e.target.value;
      this.state.foundingRoll = null;
      this.render();
    });

    bind('select[name="selectedDefense"]', (e) => { this.state.selectedDefense = e.target.value; });
    bind('select[name="selectedInfluence"]', (e) => { this.state.selectedInfluence = e.target.value; });
    bind('select[name="selectedTerrain"]', (e) => { this.state.selectedTerrain = e.target.value; });
    bind('select[name="selectedFeature"]', (e) => { this.state.selectedFeature = e.target.value; });
    bind('select[name="selectedPower"]', (e) => { this.state.selectedPower = e.target.value; });
    bind('select[name="selectedWealth"]', (e) => { this.state.selectedWealth = e.target.value; });
  }

  static #onSwitchStep(_event, target) {
    const step = target.dataset.step;
    if (step) {
      this.activeStep = step;
      this.render();
    }
  }

  static async #onRollRealm() {
    const total = await rollFoundryTotal("3d6");
    const realm = resolveRealmByRoll(total);
    this.state.realmKey = realm.key;
    this.state.realmRoll = total;
    this.#syncLiegeFromRealm();
    this.render();
  }

  static async #onRollAllResources() {
    const formula = this.state.mode === "minor" ? "5d6" : "7d6";
    for (const key of HOUSE_RESOURCE_KEYS) {
      this.state.rawRolls[key] = await rollFoundryTotal(formula);
    }
    this.render();
  }

  static async #onRollSingleResource(_event, target) {
    const key = target.dataset.resource;
    if (!HOUSE_RESOURCE_KEYS.includes(key)) return;
    const formula = this.state.mode === "minor" ? "5d6" : "7d6";
    this.state.rawRolls[key] = await rollFoundryTotal(formula);
    this.render();
  }

  static async #onAddPlayerRoll(_event, target) {
    const key = target.dataset.resource;
    if (!HOUSE_RESOURCE_KEYS.includes(key)) return;
    if (Number(this.state.playerCounts[key] ?? 0) >= 2) return;
    const add = await rollFoundryTotal("1d6");
    this.state.playerCounts[key] = Number(this.state.playerCounts[key] ?? 0) + 1;
    this.state.playerMods[key] = Number(this.state.playerMods[key] ?? 0) + add;
    this.render();
  }

  static #onClearPlayerRolls() {
    for (const key of HOUSE_RESOURCE_KEYS) {
      this.state.playerCounts[key] = 0;
      this.state.playerMods[key] = 0;
    }
    this.render();
  }

  static async #onRollFounding() {
    const roll = await rollFoundryTotal("1d6");
    const founding = resolveFoundingByRoll(roll);
    this.state.foundingKey = founding.key;
    this.state.foundingRoll = roll;
    this.render();
  }

  static async #onRollEvents() {
    const founding = HOUSE_FOUNDINGS[this.state.foundingKey] ?? HOUSE_FOUNDINGS.traditional;
    const countRoll = await rollFoundryTotal("1d6");
    const count = Math.max(1, countRoll + founding.eventMod);
    this.state.eventCount = count;

    const events = [];
    for (let i = 0; i < count; i++) {
      const eventRoll = await rollFoundryTotal("3d6");
      const evtDef = resolveHistoricalEventByRoll(eventRoll);
      const modifiers = rollEventModifiers(evtDef.key);
      events.push({
        index: i,
        isOrigin: i === 0,
        roll: eventRoll,
        key: evtDef.key,
        label: evtDef.label,
        description: evtDef.description,
        origin: evtDef.origin,
        modifiers
      });
    }
    this.state.events = events;
    this.render();
  }

  static #onAddHolding(_event, target) {
    const category = target.dataset.category;
    if (category === "defense") {
      const preset = HOUSE_HOLDING_CATALOG.defense.find((h) => h.key === this.state.selectedDefense);
      if (!preset) return;
      this.state.holdings.push({
        name: game.i18n.localize(preset.label),
        resource: "defense",
        investment: preset.investment,
        buildTime: preset.buildTime,
        fortuneModifier: 0,
        fortuneDice: "",
        description: `+${preset.defenseBonus} ${game.i18n.localize("GOT.HouseResources.defense")}`
      });
    } else if (category === "influence") {
      const preset = HOUSE_HOLDING_CATALOG.influence.find((h) => h.key === this.state.selectedInfluence);
      if (!preset) return;
      this.state.holdings.push({
        name: game.i18n.localize(preset.label),
        resource: "influence",
        investment: preset.investment,
        buildTime: "",
        fortuneModifier: 0,
        fortuneDice: "",
        description: ""
      });
    } else if (category === "lands") {
      const terrain = HOUSE_HOLDING_CATALOG.landsTerrains.find((t) => t.key === this.state.selectedTerrain);
      if (!terrain) return;
      const feature = HOUSE_HOLDING_CATALOG.landsFeatures.find((f) => f.key === this.state.selectedFeature);
      const name = feature
        ? `${game.i18n.localize(terrain.label)} — ${game.i18n.localize(feature.label)}`
        : game.i18n.localize(terrain.label);
      const investment = terrain.investment + (feature ? feature.investment : 0);
      this.state.holdings.push({
        name,
        resource: "lands",
        investment,
        buildTime: "",
        fortuneModifier: 0,
        fortuneDice: "",
        description: ""
      });
    } else if (category === "power") {
      const preset = HOUSE_HOLDING_CATALOG.power.find((h) => h.key === this.state.selectedPower);
      if (!preset) return;
      this.state.holdings.push({
        name: game.i18n.localize(preset.label),
        resource: "power",
        investment: preset.investment,
        buildTime: "",
        fortuneModifier: 0,
        fortuneDice: "",
        description: ""
      });
    } else if (category === "wealth") {
      const preset = HOUSE_HOLDING_CATALOG.wealth.find((h) => h.key === this.state.selectedWealth);
      if (!preset) return;
      this.state.holdings.push({
        name: game.i18n.localize(preset.label),
        resource: "wealth",
        investment: preset.investment,
        buildTime: preset.buildTime,
        fortuneModifier: preset.fortuneModifier ?? 0,
        fortuneDice: preset.fortuneDice ?? "",
        description: ""
      });
    }
    this.render();
  }

  static #onRemoveHolding(_event, target) {
    const idx = Number(target.dataset.index);
    if (idx >= 0 && idx < this.state.holdings.length) {
      this.state.holdings.splice(idx, 1);
      this.render();
    }
  }

  static #onRandomName() {
    this.state.name = `${game.i18n.localize("GOT.HouseCreator.HousePrefix")} ${generateHouseName()}`;
    this.render();
  }

  static #onRandomMotto() {
    const key = SAMPLE_MOTTO_KEYS[Math.floor(Math.random() * SAMPLE_MOTTO_KEYS.length)];
    this.state.motto = game.i18n.localize(key);
    this.render();
  }

  static #onRandomizeAll() {
    const liegeActor = this.state.mode === "minor" && this.state.liegeHouseId
      ? game.actors?.get(this.state.liegeHouseId)
      : null;

    const generated = generateRandomHouseData({
      mode: this.state.mode,
      realmKey: this.state.mode === "minor" && liegeActor?.system?.realmKey ? liegeActor.system.realmKey : undefined,
      liegeFoundingKey: liegeActor?.system?.founding || undefined,
      liegeInfluenceCap: liegeActor ? Number(liegeActor.system?.resources?.influence?.total ?? 0) : null
    });

    this.state.realmKey = generated.realmKey;
    this.state.realmRoll = generated.realmRoll;
    this.#syncLiegeFromRealm();
    this.state.rawRolls = { ...generated.rawRolls };
    this.state.playerMods = { ...generated.playerMods };
    this.state.playerCounts = Object.fromEntries(HOUSE_RESOURCE_KEYS.map((k) => [k, 0]));
    this.state.foundingKey = generated.foundingKey;
    this.state.eventCount = generated.events.length;
    this.state.events = generated.events;
    if (!this.actor || isHouseBlank(this.actor)) {
      this.state.name = `${game.i18n.localize("GOT.HouseCreator.HousePrefix")} ${generated.suggestedName}`;
    }
    this.state.motto = game.i18n.localize(generated.sampleMottoKey);
    this.render();
  }

  static async #onApplyHouse() {
    if (this.isSaving) return;
    const resourceMap = this.#computeResourceTotals();
    const hasAnyRoll = HOUSE_RESOURCE_KEYS.some((k) => Number(this.state.rawRolls[k] ?? 0) > 0);
    if (!hasAnyRoll) {
      ui.notifications?.warn(game.i18n.localize("GOT.HouseCreator.RollResourcesFirst"));
      this.activeStep = "resources";
      this.render();
      return;
    }

    if (this.actor && !canRunHouseCreator(this.actor)) {
      ui.notifications?.warn(game.i18n.localize("GOT.HouseCreator.LockedWarning"));
      return;
    }

    this.isSaving = true;
    try {
      const realm = HOUSE_REALMS[this.state.realmKey] ?? HOUSE_REALMS.north;
      const resourcesUpdate = {};
      for (const key of HOUSE_RESOURCE_KEYS) {
        resourcesUpdate[key] = {
          base: resourceMap[key].starting,
          modifier: 0,
          description: resourceMap[key].ratingLabel
        };
      }

      const houseUpdate = {
        name: this.state.name?.trim() || this.actor?.name || generateHouseName(),
        "system.realm": game.i18n.localize(realm.label),
        "system.realmKey": realm.key,
        "system.liege": this.state.liege?.trim() || game.i18n.localize(realm.liege),
        "system.founding": this.state.foundingKey,
        "system.houseCreated": true,
        "system.motto": this.state.motto?.trim() || "",
        "system.resources": resourcesUpdate
      };

      let targetActor = this.actor;
      if (targetActor) {
        // If resetting an existing house (GM setting enabled), remove prior holdings & events
        const existingIds = targetActor.items
          .filter((i) => i.type === "event" || i.type === "holding")
          .map((i) => i.id);
        if (existingIds.length > 0) {
          await targetActor.deleteEmbeddedDocuments("Item", existingIds);
        }
        await targetActor.update(houseUpdate);
      } else {
        targetActor = await Actor.create({
          name: houseUpdate.name,
          type: "house",
          system: {
            realm: houseUpdate["system.realm"],
            realmKey: realm.key,
            liege: houseUpdate["system.liege"],
            founding: this.state.foundingKey,
            houseCreated: true,
            motto: houseUpdate["system.motto"],
            resources: resourcesUpdate
          }
        });
      }

      const itemsToCreate = [
        ...this.state.events.map((evt) => buildEventItemData(evt)),
        ...this.state.holdings.map((h) => ({
          name: h.name,
          type: "holding",
          system: {
            resource: h.resource,
            investment: Number(h.investment ?? 0),
            buildTime: h.buildTime ?? "",
            fortuneModifier: Number(h.fortuneModifier ?? 0),
            fortuneDice: h.fortuneDice ?? "",
            description: h.description ?? ""
          }
        }))
      ];

      if (itemsToCreate.length > 0) {
        await targetActor.createEmbeddedDocuments("Item", itemsToCreate);
      }

      if (this.state.generateHeraldry) {
        await applyRandomArmoriaHeraldry(targetActor);
      }

      ui.notifications?.info(game.i18n.format("GOT.HouseCreator.AppliedNotice", { name: targetActor.name }));
      this.close();
      targetActor.sheet?.render(true);
    } finally {
      this.isSaving = false;
    }
  }
}

/**
 * Quick dialog to roll resources (7d6 or 5d6) directly on a blank (or GM-unlocked) House sheet.
 * Asks which of the Seven Realms the House belongs to (or rolls 3d6).
 * @param {Actor} houseActor
 */
export async function promptRollHouseResources(houseActor) {
  if (!canRunHouseCreator(houseActor)) {
    ui.notifications?.warn(game.i18n.localize("GOT.HouseCreator.LockedWarning"));
    return null;
  }

  const realms = Object.values(HOUSE_REALMS).map((r) => ({
    key: r.key,
    label: game.i18n.localize(r.label),
    selected: r.key === houseActor.system?.realmKey
  }));

  const content = await foundry.applications.handlebars.renderTemplate(
    "systems/got-rpg/templates/dialogs/roll-resources-dialog.hbs",
    {
      realms,
      hasRealm: Boolean(houseActor.system?.realmKey)
    }
  );

  const choice = await foundry.applications.api.DialogV2.prompt({
    window: { title: `${game.i18n.localize("GOT.HouseCreator.RollResourcesTitle")} — ${houseActor.name}` },
    content,
    ok: {
      label: game.i18n.localize("GOT.HouseCreator.RollAllResources"),
      icon: "fa-solid fa-dice-d6",
      callback: (_event, button) => {
        const form = button.form;
        return {
          realmKey: form.elements.realmKey.value,
          mode: form.elements.mode.value,
          playerCount: Number(form.elements.playerCount.value ?? 0)
        };
      }
    },
    rejectClose: false
  });

  if (!choice) return null;

  const isRandomRealm = !choice.realmKey || choice.realmKey === "random";
  const realmRoll = isRandomRealm ? await rollFoundryTotal("3d6") : null;
  const realm = isRandomRealm ? resolveRealmByRoll(realmRoll) : HOUSE_REALMS[choice.realmKey];
  const formula = choice.mode === "minor" ? "5d6" : "7d6";

  const resourcesUpdate = {};
  const bonusCounts = Object.fromEntries(HOUSE_RESOURCE_KEYS.map((k) => [k, 0]));
  const totals = {};

  for (const key of HOUSE_RESOURCE_KEYS) {
    const raw = await rollFoundryTotal(formula);
    const mod = Number(realm.modifiers[key] ?? 0);
    totals[key] = Math.max(1, raw + mod);
  }

  const playerCount = Math.max(0, Math.min(14, Math.floor(Number(choice.playerCount ?? 0))));
  for (let p = 0; p < playerCount; p++) {
    const eligible = HOUSE_RESOURCE_KEYS.filter((k) => bonusCounts[k] < 2);
    if (!eligible.length) break;
    const pick = eligible[Math.floor(Math.random() * eligible.length)];
    bonusCounts[pick] += 1;
    totals[pick] += await rollFoundryTotal("1d6");
  }

  for (const key of HOUSE_RESOURCE_KEYS) {
    resourcesUpdate[key] = {
      base: totals[key],
      modifier: 0,
      description: game.i18n.localize(getResourceRatingKey(key, totals[key]))
    };
  }

  await houseActor.update({
    "system.realm": game.i18n.localize(realm.label),
    "system.realmKey": realm.key,
    "system.liege": houseActor.system?.liege || game.i18n.localize(realm.liege),
    "system.houseCreated": true,
    "system.resources": resourcesUpdate
  });

  ui.notifications?.info(
    game.i18n.format("GOT.HouseCreator.ResourcesRolledNotice", {
      name: houseActor.name,
      realm: game.i18n.localize(realm.label)
    })
  );
  return houseActor;
}

/**
 * Quick dialog to generate a random Minor / Banner House (5d6) as a new House actor,
 * asking which Realm it belongs to (or 3d6 random), optional liege house, and auto-generating Armoria heraldry.
 * @param {object} [options]
 * @param {Actor} [options.liegeHouse]
 */
export async function promptMinorHouseGenerator(options = {}) {
  const liegeHouse = options.liegeHouse ?? null;
  const realms = Object.values(HOUSE_REALMS).map((r) => ({
    key: r.key,
    label: game.i18n.localize(r.label),
    selected: Boolean(liegeHouse?.system?.realmKey && r.key === liegeHouse.system.realmKey)
  }));

  const content = await foundry.applications.handlebars.renderTemplate(
    "systems/got-rpg/templates/dialogs/minor-house-dialog.hbs",
    {
      realms,
      liegeName: liegeHouse?.name ?? "",
      hasLiege: Boolean(liegeHouse)
    }
  );

  const choice = await foundry.applications.api.DialogV2.prompt({
    window: { title: game.i18n.localize("GOT.HouseCreator.MinorHouseTitle") },
    content,
    ok: {
      label: game.i18n.localize("GOT.HouseCreator.GenerateMinorHouse"),
      icon: "fa-solid fa-fort-awesome",
      callback: (_event, button) => {
        const form = button.form;
        return {
          name: form.elements.name.value?.trim() || "",
          realmKey: form.elements.realmKey.value,
          linkToLiege: Boolean(form.elements.linkToLiege?.checked),
          generateHeraldry: Boolean(form.elements.generateHeraldry?.checked)
        };
      }
    },
    rejectClose: false
  });

  if (!choice) return null;

  const useLiege = Boolean(liegeHouse && choice.linkToLiege);
  const resolvedRealmKey = choice.realmKey && choice.realmKey !== "random" ? choice.realmKey : undefined;

  const generated = generateRandomHouseData({
    mode: "minor",
    realmKey: useLiege && liegeHouse.system?.realmKey ? liegeHouse.system.realmKey : resolvedRealmKey,
    liegeFoundingKey: useLiege ? (liegeHouse.system?.founding || undefined) : undefined,
    liegeInfluenceCap: useLiege ? Number(liegeHouse.system?.resources?.influence?.total ?? 0) : null
  });

  const houseName = choice.name || `${game.i18n.localize("GOT.HouseCreator.HousePrefix")} ${generated.suggestedName}`;
  const resourcesData = {};
  for (const key of HOUSE_RESOURCE_KEYS) {
    resourcesData[key] = {
      base: generated.startingResources[key],
      modifier: 0,
      description: game.i18n.localize(getResourceRatingKey(key, generated.finalResources[key]))
    };
  }

  const created = await Actor.create({
    name: houseName,
    type: "house",
    system: {
      realm: game.i18n.localize(generated.realm.label),
      realmKey: generated.realmKey,
      liege: useLiege ? liegeHouse.name : game.i18n.localize(generated.realm.liege),
      founding: generated.foundingKey,
      houseCreated: true,
      motto: game.i18n.localize(generated.sampleMottoKey),
      resources: resourcesData
    }
  });

  if (created && generated.events.length > 0) {
    await created.createEmbeddedDocuments("Item", generated.events.map((evt) => buildEventItemData(evt)));
  }

  if (created && choice.generateHeraldry) {
    await applyRandomArmoriaHeraldry(created);
  }

  if (created) {
    ui.notifications?.info(
      game.i18n.format("GOT.HouseCreator.MinorHouseCreated", {
        name: created.name,
        realm: game.i18n.localize(generated.realm.label)
      })
    );
    created.sheet?.render(true);
  }

  return created;
}
