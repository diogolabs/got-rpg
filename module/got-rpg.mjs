import { GOT_CONFIG } from "./config.mjs";
import { GOT_SETTINGS, registerSettings, applyUiTheme } from "./settings.mjs";
import { CharacterDataModel } from "./data/actor-character.mjs";
import { HouseDataModel } from "./data/actor-house.mjs";
import { UnitDataModel } from "./data/actor-unit.mjs";
import { MountDataModel } from "./data/actor-mount.mjs";
import {
  WeaponDataModel,
  WeaponQualityDataModel,
  ArmorDataModel,
  EquipmentDataModel,
  PoisonDataModel,
  BenefitDataModel,
  DrawbackDataModel,
  HoldingDataModel,
  EventDataModel
} from "./data/item-models.mjs";
import { GotActor } from "./documents/got-actor.mjs";
import { GotItem } from "./documents/got-item.mjs";
import { GotCombat } from "./documents/got-combat.mjs";
import { GotRoll } from "./rolls/got-roll.mjs";
import { registerDiceSoNiceHook } from "./rolls/dice-so-nice.mjs";
import { IntrigueTrackerV2 } from "./encounters/intrigue-tracker.mjs";
import { TournamentHelperV2 } from "./encounters/tournament-helper.mjs";
import { WarfareTrackerV2 } from "./encounters/warfare-tracker.mjs";
import { CharacterSheetV2 } from "./sheets/character-sheet.mjs";
import { HouseSheetV2 } from "./sheets/house-sheet.mjs";
import { UnitSheetV2 } from "./sheets/unit-sheet.mjs";
import { MountSheetV2 } from "./sheets/mount-sheet.mjs";
import { GotItemSheetV2 } from "./sheets/item-sheet.mjs";
import {
  HouseCreatorV2,
  promptMinorHouseGenerator,
  promptRollHouseResources
} from "./sheets/house-creator.mjs";
import { HouseFortuneDialogV2, executeHouseFortuneRoll } from "./house/house-fortune.mjs";
import * as houseRules from "./house/house-rules.mjs";

Hooks.once("init", () => {
  console.log("got-rpg | Initializing Guerra dos Tronos RPG system (Foundry VTT v14)");

  registerSettings();

  CONFIG.GOT = GOT_CONFIG;
  game.got = {
    config: GOT_CONFIG,
    GotRoll,
    house: {
      HouseCreatorV2,
      HouseFortuneDialogV2,
      executeHouseFortuneRoll,
      promptMinorHouseGenerator,
      promptRollHouseResources,
      rules: houseRules
    },
    encounters: {
      IntrigueTrackerV2,
      TournamentHelperV2,
      WarfareTrackerV2
    }
  };

  CONFIG.Actor.documentClass = GotActor;
  CONFIG.Item.documentClass = GotItem;
  CONFIG.Combat.documentClass = GotCombat;

  Object.assign(CONFIG.Actor.dataModels, {
    character: CharacterDataModel,
    house: HouseDataModel,
    unit: UnitDataModel,
    mount: MountDataModel
  });

  Object.assign(CONFIG.Item.dataModels, {
    weapon: WeaponDataModel,
    weaponQuality: WeaponQualityDataModel,
    armor: ArmorDataModel,
    equipment: EquipmentDataModel,
    poison: PoisonDataModel,
    benefit: BenefitDataModel,
    drawback: DrawbackDataModel,
    holding: HoldingDataModel,
    event: EventDataModel
  });

  const ActorsCollection = foundry.documents.collections.Actors;
  const ItemsCollection = foundry.documents.collections.Items;

  ActorsCollection.registerSheet("got-rpg", CharacterSheetV2, {
    types: ["character"],
    makeDefault: true
  });
  ActorsCollection.registerSheet("got-rpg", HouseSheetV2, {
    types: ["house"],
    makeDefault: true
  });
  ActorsCollection.registerSheet("got-rpg", UnitSheetV2, {
    types: ["unit"],
    makeDefault: true
  });
  ActorsCollection.registerSheet("got-rpg", MountSheetV2, {
    types: ["mount"],
    makeDefault: true
  });
  ItemsCollection.registerSheet("got-rpg", GotItemSheetV2, {
    makeDefault: true
  });
});

Hooks.once("ready", () => {
  applyUiTheme(game.settings.get("got-rpg", GOT_SETTINGS.UI_THEME));
  console.log("got-rpg | Guerra dos Tronos RPG system ready");
});

registerDiceSoNiceHook();

Hooks.on("updateActor", (actor, changes) => {
  if (actor.type !== "character") return;
  if (!("name" in changes) && !("img" in changes) && !changes.system?.house && changes.system?.house !== null && !changes.system?.playerName) {
    return;
  }
  for (const app of foundry.applications.instances?.values?.() ?? []) {
    if (app instanceof HouseSheetV2 && app.rendered) {
      app.render();
    }
  }
});
