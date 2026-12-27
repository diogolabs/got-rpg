/**
 * Canonical, language-independent configuration tables for Guerra dos Tronos RPG.
 * All UI labels reference i18n keys under `GOT.*` so automations never depend on display names.
 */
import {
  HOUSE_REALMS,
  HOUSE_FOUNDINGS,
  HOUSE_HISTORICAL_EVENTS,
  HOUSE_FORTUNE_OUTCOMES
} from "./house/house-rules.mjs";

export const GOT_CONFIG = Object.freeze({
  SYSTEM_ID: "got-rpg",

  ABILITIES: {
    agility: {
      label: "GOT.Abilities.agility",
      specialties: ["acrobatics", "balance", "contortions", "dodge", "quickness"]
    },
    animalHandling: {
      label: "GOT.Abilities.animalHandling",
      specialties: ["charm", "drive", "ride", "train"]
    },
    athletics: {
      label: "GOT.Abilities.athletics",
      specialties: ["climb", "jump", "run", "strength", "swim", "throw"]
    },
    awareness: {
      label: "GOT.Abilities.awareness",
      specialties: ["empathy", "notice"]
    },
    cunning: {
      label: "GOT.Abilities.cunning",
      specialties: ["decipher", "logic", "memory"]
    },
    deception: {
      label: "GOT.Abilities.deception",
      specialties: ["act", "bluff", "cheat", "disguise"]
    },
    endurance: {
      label: "GOT.Abilities.endurance",
      specialties: ["resilience", "stamina"]
    },
    fighting: {
      label: "GOT.Abilities.fighting",
      specialties: ["axes", "bludgeons", "brawling", "fencing", "longBlades", "polearms", "shields", "shortBlades", "spears"]
    },
    healing: {
      label: "GOT.Abilities.healing",
      specialties: ["diagnose", "treatAilment", "treatInjury"]
    },
    knowledge: {
      label: "GOT.Abilities.knowledge",
      specialties: ["education", "research", "streetwise"]
    },
    language: {
      label: "GOT.Abilities.language",
      specialties: ["commonTongue", "highValyrian", "lowValyrian", "braavosi", "dothraki", "ghiscari", "oldTongue"]
    },
    marksmanship: {
      label: "GOT.Abilities.marksmanship",
      specialties: ["bows", "crossbows", "siege", "thrown"]
    },
    persuasion: {
      label: "GOT.Abilities.persuasion",
      specialties: ["bargain", "charm", "convince", "incite", "intimidate", "seduce", "taunt"]
    },
    status: {
      label: "GOT.Abilities.status",
      specialties: ["breeding", "reputation", "stewardship", "tournaments"]
    },
    stealth: {
      label: "GOT.Abilities.stealth",
      specialties: ["blendIn", "sneak"]
    },
    survival: {
      label: "GOT.Abilities.survival",
      specialties: ["forage", "hunt", "orientation", "track"]
    },
    thievery: {
      label: "GOT.Abilities.thievery",
      specialties: ["pickLock", "sleightOfHand", "steal"]
    },
    warfare: {
      label: "GOT.Abilities.warfare",
      specialties: ["command", "strategy", "tactics"]
    },
    will: {
      label: "GOT.Abilities.will",
      specialties: ["coordinate", "courage", "dedication"]
    }
  },

  DIFFICULTIES: {
    routine: { value: 3, label: "GOT.Difficulties.routine" },
    easy: { value: 6, label: "GOT.Difficulties.easy" },
    challenging: { value: 9, label: "GOT.Difficulties.challenging" },
    formidable: { value: 12, label: "GOT.Difficulties.formidable" },
    hard: { value: 15, label: "GOT.Difficulties.hard" },
    veryHard: { value: 18, label: "GOT.Difficulties.veryHard" },
    heroic: { value: 21, label: "GOT.Difficulties.heroic" }
  },

  DISPOSITIONS: {
    affectionate: { modifier: 5, dr: 1, label: "GOT.Dispositions.affectionate" },
    friendly: { modifier: 3, dr: 2, label: "GOT.Dispositions.friendly" },
    amiable: { modifier: 1, dr: 3, label: "GOT.Dispositions.amiable" },
    indifferent: { modifier: 0, dr: 4, label: "GOT.Dispositions.indifferent" },
    dislike: { modifier: -2, dr: 5, label: "GOT.Dispositions.dislike" },
    unfriendly: { modifier: -4, dr: 6, label: "GOT.Dispositions.unfriendly" },
    malicious: { modifier: -6, dr: 8, label: "GOT.Dispositions.malicious" }
  },

  INTRIGUE_TECHNIQUES: {
    bargain: { label: "GOT.IntrigueTechniques.bargain", ability: "persuasion", specialty: "bargain" },
    charm: { label: "GOT.IntrigueTechniques.charm", ability: "persuasion", specialty: "charm" },
    convince: { label: "GOT.IntrigueTechniques.convince", ability: "persuasion", specialty: "convince" },
    incite: { label: "GOT.IntrigueTechniques.incite", ability: "persuasion", specialty: "incite" },
    intimidate: { label: "GOT.IntrigueTechniques.intimidate", ability: "persuasion", specialty: "intimidate" },
    seduce: { label: "GOT.IntrigueTechniques.seduce", ability: "persuasion", specialty: "seduce" },
    taunt: { label: "GOT.IntrigueTechniques.taunt", ability: "persuasion", specialty: "taunt" }
  },

  WEAPON_QUALITIES: {
    adaptable: { label: "GOT.WeaponQualities.adaptable", hasValue: false },
    bulk: { label: "GOT.WeaponQualities.bulk", hasValue: true, defaultValue: "1" },
    defensive: { label: "GOT.WeaponQualities.defensive", hasValue: true, defaultValue: "+1" },
    entangle: { label: "GOT.WeaponQualities.entangle", hasValue: false },
    fast: { label: "GOT.WeaponQualities.fast", hasValue: false },
    fragile: { label: "GOT.WeaponQualities.fragile", hasValue: false },
    grab: { label: "GOT.WeaponQualities.grab", hasValue: false },
    impale: { label: "GOT.WeaponQualities.impale", hasValue: false },
    longRange: { label: "GOT.WeaponQualities.longRange", hasValue: false },
    mount: { label: "GOT.WeaponQualities.mount", hasValue: false },
    offHand: { label: "GOT.WeaponQualities.offHand", hasValue: true, defaultValue: "+1" },
    piercing: { label: "GOT.WeaponQualities.piercing", hasValue: true, defaultValue: "1" },
    powerful: { label: "GOT.WeaponQualities.powerful", hasValue: false },
    reach: { label: "GOT.WeaponQualities.reach", hasValue: false },
    reload: { label: "GOT.WeaponQualities.reload", hasValue: true, defaultValue: "Menor" },
    setForCharge: { label: "GOT.WeaponQualities.setForCharge", hasValue: false },
    shattering: { label: "GOT.WeaponQualities.shattering", hasValue: true, defaultValue: "1" },
    shortRange: { label: "GOT.WeaponQualities.shortRange", hasValue: false },
    slow: { label: "GOT.WeaponQualities.slow", hasValue: false },
    staggering: { label: "GOT.WeaponQualities.staggering", hasValue: false },
    twoHanded: { label: "GOT.WeaponQualities.twoHanded", hasValue: false },
    unwieldy: { label: "GOT.WeaponQualities.unwieldy", hasValue: false },
    vicious: { label: "GOT.WeaponQualities.vicious", hasValue: false }
  },

  WEAPON_QUALITY_TIERS: {
    poor: {
      label: "GOT.WeaponQualityTiers.poor",
      dicePenalty: 1,
      attackModifier: 0,
      damageModifier: 0
    },
    common: {
      label: "GOT.WeaponQualityTiers.common",
      dicePenalty: 0,
      attackModifier: 0,
      damageModifier: 0
    },
    superior: {
      label: "GOT.WeaponQualityTiers.superior",
      dicePenalty: 0,
      attackModifier: 1,
      damageModifier: 0
    },
    extraordinary: {
      label: "GOT.WeaponQualityTiers.extraordinary",
      dicePenalty: 0,
      attackModifier: 1,
      damageModifier: 1
    }
  },

  ARMOR_QUALITIES: {
    bulk: { label: "GOT.ArmorQualities.bulk" },
    rigid: { label: "GOT.ArmorQualities.rigid" },
    flexible: { label: "GOT.ArmorQualities.flexible" }
  },

  EQUIPPED_STATES: {
    owned: { label: "GOT.EquippedStates.owned", icon: "fa-solid fa-box-archive" },
    carried: { label: "GOT.EquippedStates.carried", icon: "fa-solid fa-bag-shopping" },
    mainHand: { label: "GOT.EquippedStates.mainHand", icon: "fa-solid fa-hand-fist" },
    offHand: { label: "GOT.EquippedStates.offHand", icon: "fa-solid fa-shield-halved" },
    twoHanded: { label: "GOT.EquippedStates.twoHanded", icon: "fa-solid fa-hands" }
  },

  HOUSE_RESOURCES: {
    defense: { label: "GOT.HouseResources.defense" },
    influence: { label: "GOT.HouseResources.influence" },
    lands: { label: "GOT.HouseResources.lands" },
    law: { label: "GOT.HouseResources.law" },
    population: { label: "GOT.HouseResources.population" },
    power: { label: "GOT.HouseResources.power" },
    wealth: { label: "GOT.HouseResources.wealth" }
  },

  HOUSE_REALMS,
  HOUSE_FOUNDINGS,
  HOUSE_HISTORICAL_EVENTS,
  HOUSE_FORTUNE_OUTCOMES,

  HOUSE_ROLES: {
    head: { label: "GOT.HouseRoles.head", unique: true },
    consort: { label: "GOT.HouseRoles.consort" },
    heir: { label: "GOT.HouseRoles.heir" },
    family: { label: "GOT.HouseRoles.family" },
    ward: { label: "GOT.HouseRoles.ward" },
    maester: { label: "GOT.HouseRoles.maester" },
    septon: { label: "GOT.HouseRoles.septon" },
    castellan: { label: "GOT.HouseRoles.castellan" },
    masterAtArms: { label: "GOT.HouseRoles.masterAtArms" },
    steward: { label: "GOT.HouseRoles.steward" },
    masterOfHorse: { label: "GOT.HouseRoles.masterOfHorse" },
    masterOfHunt: { label: "GOT.HouseRoles.masterOfHunt" },
    kennelmaster: { label: "GOT.HouseRoles.kennelmaster" },
    swornSword: { label: "GOT.HouseRoles.swornSword" },
    courtier: { label: "GOT.HouseRoles.courtier" },
    retainer: { label: "GOT.HouseRoles.retainer" },
    servant: { label: "GOT.HouseRoles.servant" }
  },

  UNIT_TYPES: {
    archers: { label: "GOT.UnitTypes.archers" },
    bodyguard: { label: "GOT.UnitTypes.bodyguard" },
    cavalry: { label: "GOT.UnitTypes.cavalry" },
    criminals: { label: "GOT.UnitTypes.criminals" },
    crusaders: { label: "GOT.UnitTypes.crusaders" },
    engineers: { label: "GOT.UnitTypes.engineers" },
    garrison: { label: "GOT.UnitTypes.garrison" },
    guerrillas: { label: "GOT.UnitTypes.guerrillas" },
    infantry: { label: "GOT.UnitTypes.infantry" },
    levies: { label: "GOT.UnitTypes.levies" },
    mercenaries: { label: "GOT.UnitTypes.mercenaries" },
    raiders: { label: "GOT.UnitTypes.raiders" },
    sailors: { label: "GOT.UnitTypes.sailors" },
    scouts: { label: "GOT.UnitTypes.scouts" },
    special: { label: "GOT.UnitTypes.special" },
    support: { label: "GOT.UnitTypes.support" },
    warships: { label: "GOT.UnitTypes.warships" }
  },

  WARFARE_ORDERS: {
    attack: { label: "GOT.WarfareOrders.attack" },
    charge: { label: "GOT.WarfareOrders.charge" },
    deploy: { label: "GOT.WarfareOrders.deploy" },
    flank: { label: "GOT.WarfareOrders.flank" },
    march: { label: "GOT.WarfareOrders.march" },
    rally: { label: "GOT.WarfareOrders.rally" },
    regroup: { label: "GOT.WarfareOrders.regroup" },
    retreat: { label: "GOT.WarfareOrders.retreat" },
    standFast: { label: "GOT.WarfareOrders.standFast" }
  },

  INITIATIVE_TYPES: {
    combat: { label: "GOT.InitiativeTypes.combat", ability: "agility", specialty: "quickness" },
    intrigue: { label: "GOT.InitiativeTypes.intrigue", ability: "status", specialty: "reputation" },
    warfare: { label: "GOT.InitiativeTypes.warfare", ability: "warfare", specialty: "strategy" },
    tournament: { label: "GOT.InitiativeTypes.tournament", ability: "animalHandling", specialty: "ride" }
  }
});
