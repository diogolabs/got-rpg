/**
 * Pure rules engine for Chapter 6 (House & Lands) and Chapter 11 (House Fortune)
 * of Guerra dos Tronos RPG — Módulo Básico.
 * No Foundry DOM dependencies so it can be unit-tested directly in Node.
 */

export const HOUSE_RESOURCE_KEYS = [
  "defense",
  "influence",
  "law",
  "power",
  "population",
  "wealth",
  "lands"
];

/**
 * Table 6-1 (Starting Realm) + Table 6-2 (Starting Resources) + Terrains/Features by Realm.
 */
export const HOUSE_REALMS = Object.freeze({
  kingsLanding: {
    key: "kingsLanding",
    label: "GOT.HouseRealms.kingsLanding.Name",
    liege: "GOT.HouseRealms.kingsLanding.Liege",
    rollMin: 3,
    rollMax: 3,
    modifiers: { defense: 5, influence: -5, law: 20, power: -5, population: 5, wealth: -5, lands: -5 },
    terrains: ["plains"],
    features: ["water", "community", "coast", "road", "forest", "pasture", "ruin"]
  },
  dragonstone: {
    key: "dragonstone",
    label: "GOT.HouseRealms.dragonstone.Name",
    liege: "GOT.HouseRealms.dragonstone.Liege",
    rollMin: 4,
    rollMax: 4,
    modifiers: { defense: 20, influence: -5, law: 5, power: 0, population: 0, wealth: -5, lands: -5 },
    terrains: ["hills", "plains", "wetland"],
    features: ["community", "coast", "road", "island", "pasture", "ruin"]
  },
  north: {
    key: "north",
    label: "GOT.HouseRealms.north.Name",
    liege: "GOT.HouseRealms.north.Liege",
    rollMin: 5,
    rollMax: 6,
    modifiers: { defense: 5, influence: 10, law: -10, power: -5, population: -5, wealth: -5, lands: 20 },
    terrains: ["hills", "mountains", "plains", "wetland"],
    features: ["water", "community", "coast", "road", "forest", "island", "pasture", "ruin"]
  },
  ironIslands: {
    key: "ironIslands",
    label: "GOT.HouseRealms.ironIslands.Name",
    liege: "GOT.HouseRealms.ironIslands.Liege",
    rollMin: 7,
    rollMax: 7,
    modifiers: { defense: 10, influence: -5, law: 0, power: 10, population: 0, wealth: 0, lands: -5 },
    terrains: ["hills", "plains"],
    features: ["community", "coast", "road", "island", "pasture", "ruin"]
  },
  riverlands: {
    key: "riverlands",
    label: "GOT.HouseRealms.riverlands.Name",
    liege: "GOT.HouseRealms.riverlands.Liege",
    rollMin: 8,
    rollMax: 9,
    modifiers: { defense: -5, influence: -5, law: 0, power: 0, population: 10, wealth: 5, lands: 5 },
    terrains: ["hills", "plains", "wetland"],
    features: ["water", "community", "road", "pasture", "ruin"]
  },
  mountainsOfTheMoon: {
    key: "mountainsOfTheMoon",
    label: "GOT.HouseRealms.mountainsOfTheMoon.Name",
    liege: "GOT.HouseRealms.mountainsOfTheMoon.Liege",
    rollMin: 10,
    rollMax: 11,
    modifiers: { defense: 20, influence: 10, law: -10, power: 0, population: -5, wealth: 0, lands: -5 },
    terrains: ["hills", "mountains"],
    features: ["water", "community", "coast", "road", "island", "pasture", "ruin"]
  },
  westerlands: {
    key: "westerlands",
    label: "GOT.HouseRealms.westerlands.Name",
    liege: "GOT.HouseRealms.westerlands.Liege",
    rollMin: 12,
    rollMax: 13,
    modifiers: { defense: -5, influence: 10, law: -5, power: 0, population: -5, wealth: 20, lands: -5 },
    terrains: ["hills", "mountains", "plains"],
    features: ["water", "community", "coast", "road", "island", "pasture", "ruin"]
  },
  reach: {
    key: "reach",
    label: "GOT.HouseRealms.reach.Name",
    liege: "GOT.HouseRealms.reach.Liege",
    rollMin: 14,
    rollMax: 15,
    modifiers: { defense: -5, influence: 10, law: -5, power: 0, population: 5, wealth: 5, lands: 0 },
    terrains: ["plains"],
    features: ["water", "community", "coast", "road", "island", "pasture", "ruin"]
  },
  stormlands: {
    key: "stormlands",
    label: "GOT.HouseRealms.stormlands.Name",
    liege: "GOT.HouseRealms.stormlands.Liege",
    rollMin: 16,
    rollMax: 17,
    modifiers: { defense: 5, influence: 0, law: 10, power: 5, population: -5, wealth: 0, lands: -5 },
    terrains: ["hills", "mountains", "plains", "wetland"],
    features: ["water", "community", "coast", "road", "forest", "island", "pasture", "ruin"]
  },
  dorne: {
    key: "dorne",
    label: "GOT.HouseRealms.dorne.Name",
    liege: "GOT.HouseRealms.dorne.Liege",
    rollMin: 18,
    rollMax: 18,
    modifiers: { defense: 0, influence: -5, law: -5, power: 10, population: 0, wealth: 0, lands: 10 },
    terrains: ["hills", "mountains", "plains"],
    features: ["water", "community", "coast", "road", "island", "ruin"]
  }
});

/**
 * Table 6-3: Founding (1d6).
 */
export const HOUSE_FOUNDINGS = Object.freeze({
  ancient: {
    key: "ancient",
    roll: 1,
    order: 1,
    label: "GOT.HouseFoundings.ancient.Name",
    era: "GOT.HouseFoundings.ancient.Era",
    eventMod: 3
  },
  veryOld: {
    key: "veryOld",
    roll: 2,
    order: 2,
    label: "GOT.HouseFoundings.veryOld.Name",
    era: "GOT.HouseFoundings.veryOld.Era",
    eventMod: 2
  },
  old: {
    key: "old",
    roll: 3,
    order: 3,
    label: "GOT.HouseFoundings.old.Name",
    era: "GOT.HouseFoundings.old.Era",
    eventMod: 1
  },
  traditional: {
    key: "traditional",
    roll: 4,
    order: 4,
    label: "GOT.HouseFoundings.traditional.Name",
    era: "GOT.HouseFoundings.traditional.Era",
    eventMod: 0
  },
  recent: {
    key: "recent",
    roll: 5,
    order: 5,
    label: "GOT.HouseFoundings.recent.Name",
    era: "GOT.HouseFoundings.recent.Era",
    eventMod: -1
  },
  new: {
    key: "new",
    roll: 6,
    order: 6,
    label: "GOT.HouseFoundings.new.Name",
    era: "GOT.HouseFoundings.new.Era",
    eventMod: -2
  }
});

export const HOUSE_FOUNDING_ORDER = ["ancient", "veryOld", "old", "traditional", "recent", "new"];

/**
 * Table 6-4: Historical Events (3d6).
 * Modifier tokens: "-2d6", "-1d6", "+1d6", "+2d6", "+6-2d6".
 * Special flag `chooseTwo: true` for Infrastructure (+1d6 to two chosen resources).
 */
export const HOUSE_HISTORICAL_EVENTS = Object.freeze({
  doom: {
    key: "doom",
    roll: 3,
    label: "GOT.HouseEvents.doom.Name",
    description: "GOT.HouseEvents.doom.Description",
    origin: "GOT.HouseEvents.doom.Origin",
    modifiers: {
      defense: "-2d6",
      influence: "-2d6",
      law: "-2d6",
      power: "-2d6",
      population: "-2d6",
      wealth: "-2d6",
      lands: "-2d6"
    }
  },
  defeat: {
    key: "defeat",
    roll: 4,
    label: "GOT.HouseEvents.defeat.Name",
    description: "GOT.HouseEvents.defeat.Description",
    origin: "GOT.HouseEvents.defeat.Origin",
    modifiers: {
      defense: "-1d6",
      influence: "-1d6",
      power: "-1d6",
      population: "-1d6",
      wealth: "-1d6",
      lands: "-1d6"
    }
  },
  catastrophe: {
    key: "catastrophe",
    roll: 5,
    label: "GOT.HouseEvents.catastrophe.Name",
    description: "GOT.HouseEvents.catastrophe.Description",
    origin: "GOT.HouseEvents.catastrophe.Origin",
    modifiers: {
      law: "-1d6",
      power: "-1d6",
      population: "-1d6",
      wealth: "-1d6"
    }
  },
  madness: {
    key: "madness",
    roll: 6,
    label: "GOT.HouseEvents.madness.Name",
    description: "GOT.HouseEvents.madness.Description",
    origin: "GOT.HouseEvents.madness.Origin",
    modifiers: {
      defense: "+6-2d6",
      influence: "+6-2d6",
      law: "+6-2d6",
      power: "+6-2d6",
      population: "+6-2d6",
      wealth: "+6-2d6",
      lands: "+6-2d6"
    }
  },
  invasion: {
    key: "invasion",
    roll: 7,
    label: "GOT.HouseEvents.invasion.Name",
    description: "GOT.HouseEvents.invasion.Description",
    origin: "GOT.HouseEvents.invasion.Origin",
    modifiers: {
      law: "-2d6",
      power: "-1d6",
      population: "-1d6",
      wealth: "-1d6"
    }
  },
  scandal: {
    key: "scandal",
    roll: 8,
    label: "GOT.HouseEvents.scandal.Name",
    description: "GOT.HouseEvents.scandal.Description",
    origin: "GOT.HouseEvents.scandal.Origin",
    modifiers: {
      influence: "-1d6",
      power: "-1d6",
      wealth: "-1d6",
      lands: "-1d6"
    }
  },
  treachery: {
    key: "treachery",
    roll: 9,
    label: "GOT.HouseEvents.treachery.Name",
    description: "GOT.HouseEvents.treachery.Description",
    origin: "GOT.HouseEvents.treachery.Origin",
    modifiers: {
      influence: "-1d6",
      law: "-1d6",
      power: "+1d6"
    }
  },
  decline: {
    key: "decline",
    roll: 10,
    label: "GOT.HouseEvents.decline.Name",
    description: "GOT.HouseEvents.decline.Description",
    origin: "GOT.HouseEvents.decline.Origin",
    modifiers: {
      influence: "-1d6",
      power: "-1d6",
      wealth: "-1d6",
      lands: "-1d6"
    }
  },
  infrastructure: {
    key: "infrastructure",
    roll: 11,
    label: "GOT.HouseEvents.infrastructure.Name",
    description: "GOT.HouseEvents.infrastructure.Description",
    origin: "GOT.HouseEvents.infrastructure.Origin",
    chooseTwo: true,
    modifiers: {}
  },
  ascension: {
    key: "ascension",
    roll: 12,
    label: "GOT.HouseEvents.ascension.Name",
    description: "GOT.HouseEvents.ascension.Description",
    origin: "GOT.HouseEvents.ascension.Origin",
    modifiers: {
      influence: "+1d6",
      power: "+1d6",
      wealth: "+1d6",
      lands: "+1d6"
    }
  },
  favor: {
    key: "favor",
    roll: 13,
    label: "GOT.HouseEvents.favor.Name",
    description: "GOT.HouseEvents.favor.Description",
    origin: "GOT.HouseEvents.favor.Origin",
    modifiers: {
      influence: "+1d6",
      law: "+1d6",
      power: "+1d6",
      lands: "+1d6"
    }
  },
  victory: {
    key: "victory",
    roll: 14,
    label: "GOT.HouseEvents.victory.Name",
    description: "GOT.HouseEvents.victory.Description",
    origin: "GOT.HouseEvents.victory.Origin",
    modifiers: {
      defense: "+1d6",
      influence: "+1d6",
      power: "+1d6"
    }
  },
  villain: {
    key: "villain",
    roll: 15,
    label: "GOT.HouseEvents.villain.Name",
    description: "GOT.HouseEvents.villain.Description",
    origin: "GOT.HouseEvents.villain.Origin",
    modifiers: {
      influence: "+1d6",
      law: "-1d6",
      power: "+1d6",
      population: "-1d6"
    }
  },
  glory: {
    key: "glory",
    roll: 16,
    label: "GOT.HouseEvents.glory.Name",
    description: "GOT.HouseEvents.glory.Description",
    origin: "GOT.HouseEvents.glory.Origin",
    modifiers: {
      defense: "+1d6",
      influence: "+1d6",
      law: "+1d6",
      power: "+1d6"
    }
  },
  conquest: {
    key: "conquest",
    roll: 17,
    label: "GOT.HouseEvents.conquest.Name",
    description: "GOT.HouseEvents.conquest.Description",
    origin: "GOT.HouseEvents.conquest.Origin",
    modifiers: {
      defense: "-1d6",
      influence: "+1d6",
      law: "-1d6",
      population: "+1d6",
      wealth: "+1d6",
      lands: "+1d6"
    }
  },
  boon: {
    key: "boon",
    roll: 18,
    label: "GOT.HouseEvents.boon.Name",
    description: "GOT.HouseEvents.boon.Description",
    origin: "GOT.HouseEvents.boon.Origin",
    modifiers: {
      defense: "+1d6",
      influence: "+2d6",
      law: "+1d6",
      power: "+2d6",
      population: "+1d6",
      wealth: "+2d6",
      lands: "+1d6"
    }
  }
});

/**
 * Chapter 6 official holding presets for quick creation.
 */
export const HOUSE_HOLDING_CATALOG = Object.freeze({
  defense: [
    { key: "tower", label: "GOT.HouseHoldings.tower", investment: 10, buildTime: "36 + 10d6", defenseBonus: 3 },
    { key: "hall", label: "GOT.HouseHoldings.hall", investment: 20, buildTime: "60 + 10d6", defenseBonus: 4 },
    { key: "smallCastle", label: "GOT.HouseHoldings.smallCastle", investment: 30, buildTime: "72 + 10d6", defenseBonus: 6 },
    { key: "castle", label: "GOT.HouseHoldings.castle", investment: 40, buildTime: "96 + 10d6", defenseBonus: 8 },
    { key: "superiorCastle", label: "GOT.HouseHoldings.superiorCastle", investment: 50, buildTime: "144 + 10d6", defenseBonus: 12 }
  ],
  influence: [
    { key: "firstHeir", label: "GOT.HouseHoldings.firstHeir", investment: 20, buildTime: "" },
    { key: "secondHeir", label: "GOT.HouseHoldings.secondHeir", investment: 10, buildTime: "" },
    { key: "otherHeir", label: "GOT.HouseHoldings.otherHeir", investment: 5, buildTime: "" }
  ],
  landsTerrains: [
    { key: "wetland", label: "GOT.HouseHoldings.terrain.wetland", investment: 3 },
    { key: "plains", label: "GOT.HouseHoldings.terrain.plains", investment: 5 },
    { key: "hills", label: "GOT.HouseHoldings.terrain.hills", investment: 7 },
    { key: "mountains", label: "GOT.HouseHoldings.terrain.mountains", investment: 9 }
  ],
  landsFeatures: [
    { key: "stream", category: "water", label: "GOT.HouseHoldings.feature.stream", investment: 1 },
    { key: "river", category: "water", label: "GOT.HouseHoldings.feature.river", investment: 3 },
    { key: "smallLake", category: "water", label: "GOT.HouseHoldings.feature.smallLake", investment: 5 },
    { key: "largeLake", category: "water", label: "GOT.HouseHoldings.feature.largeLake", investment: 7 },
    { key: "hamlet", category: "community", label: "GOT.HouseHoldings.feature.hamlet", investment: 10 },
    { key: "smallTown", category: "community", label: "GOT.HouseHoldings.feature.smallTown", investment: 20 },
    { key: "largeTown", category: "community", label: "GOT.HouseHoldings.feature.largeTown", investment: 30 },
    { key: "smallCity", category: "community", label: "GOT.HouseHoldings.feature.smallCity", investment: 40 },
    { key: "largeCity", category: "community", label: "GOT.HouseHoldings.feature.largeCity", investment: 50 },
    { key: "coast", category: "coast", label: "GOT.HouseHoldings.feature.coast", investment: 3 },
    { key: "road", category: "road", label: "GOT.HouseHoldings.feature.road", investment: 5 },
    { key: "lightForest", category: "forest", label: "GOT.HouseHoldings.feature.lightForest", investment: 3 },
    { key: "denseForest", category: "forest", label: "GOT.HouseHoldings.feature.denseForest", investment: 5 },
    { key: "island", category: "island", label: "GOT.HouseHoldings.feature.island", investment: 10 },
    { key: "pasture", category: "pasture", label: "GOT.HouseHoldings.feature.pasture", investment: 1 },
    { key: "ruin", category: "ruin", label: "GOT.HouseHoldings.feature.ruin", investment: 3 }
  ],
  power: [
    { key: "bannerHouseFirst", label: "GOT.HouseHoldings.bannerHouseFirst", investment: 20, buildTime: "", isBannerHouse: true },
    { key: "bannerHouseSecond", label: "GOT.HouseHoldings.bannerHouseSecond", investment: 10, buildTime: "", isBannerHouse: true },
    { key: "bannerHouseExtra", label: "GOT.HouseHoldings.bannerHouseExtra", investment: 5, buildTime: "", isBannerHouse: true },
    { key: "greenGarrison", label: "GOT.HouseHoldings.greenGarrison", investment: 3, buildTime: "" },
    { key: "trainedGarrison", label: "GOT.HouseHoldings.trainedGarrison", investment: 5, buildTime: "" },
    { key: "trainedInfantry", label: "GOT.HouseHoldings.trainedInfantry", investment: 7, buildTime: "" },
    { key: "trainedArchers", label: "GOT.HouseHoldings.trainedArchers", investment: 6, buildTime: "" },
    { key: "trainedCavalry", label: "GOT.HouseHoldings.trainedCavalry", investment: 8, buildTime: "" },
    { key: "greenWarships", label: "GOT.HouseHoldings.greenWarships", investment: 8, buildTime: "" },
    { key: "greenLevies", label: "GOT.HouseHoldings.greenLevies", investment: 1, buildTime: "" }
  ],
  wealth: [
    { key: "artisan", label: "GOT.HouseHoldings.artisan", investment: 10, buildTime: "2d6", fortuneModifier: 1, fortuneDice: "" },
    { key: "godswood", label: "GOT.HouseHoldings.godswood", investment: 5, buildTime: "24 + 2d6", fortuneModifier: 0, fortuneDice: "2d6 - 6", realmOnly: "north" },
    { key: "guild", label: "GOT.HouseHoldings.guild", investment: 15, buildTime: "2d6", fortuneModifier: 0, fortuneDice: "" },
    { key: "maester", label: "GOT.HouseHoldings.maester", investment: 10, buildTime: "1d6", fortuneModifier: 3, fortuneDice: "" },
    { key: "marketplace", label: "GOT.HouseHoldings.marketplace", investment: 10, buildTime: "1d6", fortuneModifier: 0, fortuneDice: "" },
    { key: "mine", label: "GOT.HouseHoldings.mine", investment: 10, buildTime: "24 + 2d6", fortuneModifier: 5, fortuneDice: "" },
    { key: "port", label: "GOT.HouseHoldings.port", investment: 10, buildTime: "3d6", fortuneModifier: 5, fortuneDice: "" },
    { key: "sept", label: "GOT.HouseHoldings.sept", investment: 15, buildTime: "12 + 2d6", fortuneModifier: 3, fortuneDice: "" }
  ]
});

/**
 * Chapter 6 (Table 6-18) + Chapter 11 (pp. 263-264) House Fortune outcomes.
 */
export const HOUSE_FORTUNE_OUTCOMES = Object.freeze({
  disaster: {
    key: "disaster",
    label: "GOT.HouseFortune.Outcomes.disaster.Name",
    description: "GOT.HouseFortune.Outcomes.disaster.Description",
    effect: "GOT.HouseFortune.Outcomes.disaster.Effect",
    tone: "negative-severe"
  },
  bane: {
    key: "bane",
    label: "GOT.HouseFortune.Outcomes.bane.Name",
    description: "GOT.HouseFortune.Outcomes.bane.Description",
    effect: "GOT.HouseFortune.Outcomes.bane.Effect",
    tone: "negative-major"
  },
  decline: {
    key: "decline",
    label: "GOT.HouseFortune.Outcomes.decline.Name",
    description: "GOT.HouseFortune.Outcomes.decline.Description",
    effect: "GOT.HouseFortune.Outcomes.decline.Effect",
    tone: "negative-minor"
  },
  growth: {
    key: "growth",
    label: "GOT.HouseFortune.Outcomes.growth.Name",
    description: "GOT.HouseFortune.Outcomes.growth.Description",
    effect: "GOT.HouseFortune.Outcomes.growth.Effect",
    tone: "positive-minor"
  },
  blessing: {
    key: "blessing",
    label: "GOT.HouseFortune.Outcomes.blessing.Name",
    description: "GOT.HouseFortune.Outcomes.blessing.Description",
    effect: "GOT.HouseFortune.Outcomes.blessing.Effect",
    tone: "positive-major"
  },
  boon: {
    key: "boon",
    label: "GOT.HouseFortune.Outcomes.boon.Name",
    description: "GOT.HouseFortune.Outcomes.boon.Description",
    effect: "GOT.HouseFortune.Outcomes.boon.Effect",
    tone: "positive-severe"
  }
});

/**
 * Sample mottos from Chapter 6 (p. 144) for random inspiration.
 */
export const SAMPLE_MOTTO_KEYS = Object.freeze([
  "GOT.HouseCreator.SampleMottos.1",
  "GOT.HouseCreator.SampleMottos.2",
  "GOT.HouseCreator.SampleMottos.3",
  "GOT.HouseCreator.SampleMottos.4",
  "GOT.HouseCreator.SampleMottos.5",
  "GOT.HouseCreator.SampleMottos.6",
  "GOT.HouseCreator.SampleMottos.7",
  "GOT.HouseCreator.SampleMottos.8",
  "GOT.HouseCreator.SampleMottos.9",
  "GOT.HouseCreator.SampleMottos.10"
]);

/**
 * Procedural Westerosi minor house name syllables for quick random generation.
 */
const NAME_PREFIXES = [
  "Ald", "Ash", "Black", "Bram", "Cold", "Cor", "Crow", "Dark", "Deep", "Dun",
  "Fair", "Fell", "Flint", "Frost", "Glen", "Gold", "Gray", "Green", "Grim", "Hart",
  "Haw", "High", "Horn", "Iron", "Kar", "Long", "Mar", "Mist", "Moor", "Oak",
  "Red", "Rock", "Salt", "Sea", "Silver", "Snow", "Stone", "Storm", "Sun", "Thorn",
  "Vale", "West", "White", "Wild", "Wolf"
];

const NAME_SUFFIXES = [
  "brook", "burn", "bury", "cliff", "croft", "dale", "fell", "field", "ford", "fort",
  "garde", "glen", "hall", "haven", "helm", "hill", "hold", "hurst", "keep", "land",
  "lock", "mark", "mere", "mont", "moor", "ridge", "rock", "shaw", "shire", "stead",
  "stone", "thorn", "vale", "ward", "watch", "water", "well", "wick", "wood", "worth"
];

/**
 * Roll `count` d6 using a supplied RNG (defaults to Math.random).
 * @param {number} count
 * @param {() => number} [rng]
 * @returns {{ dice: number[], total: number }}
 */
export function rollD6(count, rng = Math.random) {
  const n = Math.max(0, Math.floor(count));
  const dice = [];
  let total = 0;
  for (let i = 0; i < n; i++) {
    const val = Math.floor(rng() * 6) + 1;
    dice.push(val);
    total += val;
  }
  return { dice, total };
}

/**
 * Resolve Table 6-1: Starting Realm from a 3d6 total (3..18).
 * @param {number} total
 * @returns {object}
 */
export function resolveRealmByRoll(total) {
  const clamped = Math.max(3, Math.min(18, Math.round(Number(total) || 3)));
  for (const realm of Object.values(HOUSE_REALMS)) {
    if (clamped >= realm.rollMin && clamped <= realm.rollMax) return realm;
  }
  return HOUSE_REALMS.north;
}

/**
 * Resolve Table 6-3: Founding from a 1d6 roll (1..6).
 * @param {number} roll
 * @returns {object}
 */
export function resolveFoundingByRoll(roll) {
  const clamped = Math.max(1, Math.min(6, Math.round(Number(roll) || 4)));
  for (const founding of Object.values(HOUSE_FOUNDINGS)) {
    if (founding.roll === clamped) return founding;
  }
  return HOUSE_FOUNDINGS.traditional;
}

/**
 * Returns the founding era one step younger than the given founding (used for Banner Houses, p. 138).
 * @param {string} liegeFoundingKey
 * @returns {object}
 */
export function getNextYoungerFounding(liegeFoundingKey) {
  const idx = HOUSE_FOUNDING_ORDER.indexOf(liegeFoundingKey);
  if (idx === -1) return HOUSE_FOUNDINGS.recent;
  const nextIdx = Math.min(HOUSE_FOUNDING_ORDER.length - 1, idx + 1);
  return HOUSE_FOUNDINGS[HOUSE_FOUNDING_ORDER[nextIdx]];
}

/**
 * Resolve Table 6-4: Historical Event from a 3d6 total (3..18).
 * @param {number} total
 * @returns {object}
 */
export function resolveHistoricalEventByRoll(total) {
  const clamped = Math.max(3, Math.min(18, Math.round(Number(total) || 11)));
  for (const evt of Object.values(HOUSE_HISTORICAL_EVENTS)) {
    if (evt.roll === clamped) return evt;
  }
  return HOUSE_HISTORICAL_EVENTS.infrastructure;
}

/**
 * Evaluate a Table 6-4 modifier token ("-2d6", "-1d6", "+1d6", "+2d6", "+6-2d6").
 * @param {string} expr
 * @param {() => number} [rng]
 * @returns {number}
 */
export function evaluateEventModifierExpr(expr, rng = Math.random) {
  switch (expr) {
    case "-2d6": return -rollD6(2, rng).total;
    case "-1d6": return -rollD6(1, rng).total;
    case "+1d6": return rollD6(1, rng).total;
    case "+2d6": return rollD6(2, rng).total;
    case "+6-2d6": return 6 - rollD6(2, rng).total;
    default: return 0;
  }
}

/**
 * Roll concrete resource modifiers for a historical event.
 * @param {string} eventKey
 * @param {string[]} [chosenTwo] - For Infrastructure, two distinct resource keys.
 * @param {() => number} [rng]
 * @returns {Record<string, number>}
 */
export function rollEventModifiers(eventKey, chosenTwo = [], rng = Math.random) {
  const evt = HOUSE_HISTORICAL_EVENTS[eventKey];
  const result = {};
  for (const key of HOUSE_RESOURCE_KEYS) result[key] = 0;
  if (!evt) return result;

  if (evt.chooseTwo) {
    let picks = chosenTwo.filter((k) => HOUSE_RESOURCE_KEYS.includes(k));
    picks = [...new Set(picks)].slice(0, 2);
    while (picks.length < 2) {
      const candidate = HOUSE_RESOURCE_KEYS[Math.floor(rng() * HOUSE_RESOURCE_KEYS.length)];
      if (!picks.includes(candidate)) picks.push(candidate);
    }
    for (const k of picks) {
      result[k] = rollD6(1, rng).total;
    }
    return result;
  }

  for (const [resKey, expr] of Object.entries(evt.modifiers)) {
    result[resKey] = evaluateEventModifierExpr(expr, rng);
  }
  return result;
}

/**
 * Table 6-5: Maximum Lord Status from Influence total.
 * @param {number} influence
 * @returns {number}
 */
export function getInfluenceMaxStatus(influence) {
  const val = Math.max(0, Math.floor(Number(influence) || 0));
  if (val <= 10) return 2;
  if (val <= 20) return 3;
  if (val <= 40) return 4;
  if (val <= 50) return 5;
  if (val <= 60) return 6;
  if (val <= 70) return 7;
  return 8;
}

/**
 * Resource rating tier key (0, 1..10, 11..20, ..., 61..70+) for i18n lookup.
 * @param {number} value
 * @returns {string}
 */
export function getResourceTierKey(value) {
  const val = Math.max(0, Math.floor(Number(value) || 0));
  if (val === 0) return "t0";
  if (val <= 10) return "t1";
  if (val <= 20) return "t2";
  if (val <= 30) return "t3";
  if (val <= 40) return "t4";
  if (val <= 50) return "t5";
  if (val <= 60) return "t6";
  return "t7";
}

/**
 * Returns the i18n key for a resource's qualitative rating description.
 * @param {string} resourceKey
 * @param {number} value
 * @returns {string}
 */
export function getResourceRatingKey(resourceKey, value) {
  return `GOT.HouseRatings.${resourceKey}.${getResourceTierKey(value)}`;
}

/**
 * House Fortune modifier from Law (Chapter 6, p. 136).
 * @param {number} law
 * @returns {number}
 */
export function getLawFortuneModifier(law) {
  const val = Math.max(0, Math.floor(Number(law) || 0));
  if (val === 0) return -20;
  if (val <= 10) return -10;
  if (val <= 20) return -5;
  if (val <= 30) return -2;
  if (val <= 40) return -1;
  if (val <= 50) return 0;
  if (val <= 60) return 1;
  if (val <= 70) return 2;
  return 5;
}

/**
 * House Fortune modifier from Population (Chapter 6, p. 137).
 * @param {number} population
 * @returns {number}
 */
export function getPopulationFortuneModifier(population) {
  const val = Math.max(0, Math.floor(Number(population) || 0));
  if (val === 0) return -10;
  if (val <= 10) return -5;
  if (val <= 20) return 0;
  if (val <= 30) return 1;
  if (val <= 40) return 3;
  if (val <= 50) return 1;
  if (val <= 60) return 0;
  if (val <= 70) return -5;
  return -10;
}

/**
 * Table 6-18: House Fortune (Sorte da Casa) outcome lookup.
 * @param {number} total
 * @returns {object}
 */
export function resolveHouseFortuneOutcome(total) {
  const n = Math.floor(Number(total) || 0);
  if (n <= 2) return HOUSE_FORTUNE_OUTCOMES.disaster;
  if (n === 3) return HOUSE_FORTUNE_OUTCOMES.bane;
  if (n === 4) return HOUSE_FORTUNE_OUTCOMES.decline;
  if (n === 5) return HOUSE_FORTUNE_OUTCOMES.disaster;
  if (n === 6) return HOUSE_FORTUNE_OUTCOMES.growth;
  if (n === 7) return HOUSE_FORTUNE_OUTCOMES.decline;
  if (n === 8) return HOUSE_FORTUNE_OUTCOMES.growth;
  if (n === 9) return HOUSE_FORTUNE_OUTCOMES.bane;
  if (n === 10) return HOUSE_FORTUNE_OUTCOMES.decline;
  if (n === 11) return HOUSE_FORTUNE_OUTCOMES.growth;
  if (n === 12) return HOUSE_FORTUNE_OUTCOMES.boon;
  if (n === 13) return HOUSE_FORTUNE_OUTCOMES.decline;
  if (n === 14) return HOUSE_FORTUNE_OUTCOMES.blessing;
  if (n === 15) return HOUSE_FORTUNE_OUTCOMES.growth;
  if (n === 16) return HOUSE_FORTUNE_OUTCOMES.bane;
  if (n === 17) return HOUSE_FORTUNE_OUTCOMES.decline;
  if (n === 18) return HOUSE_FORTUNE_OUTCOMES.blessing;
  if (n === 19) return HOUSE_FORTUNE_OUTCOMES.bane;
  if (n === 20) return HOUSE_FORTUNE_OUTCOMES.blessing;
  if (n <= 22) return HOUSE_FORTUNE_OUTCOMES.growth;
  if (n === 23) return HOUSE_FORTUNE_OUTCOMES.bane;
  if (n <= 25) return HOUSE_FORTUNE_OUTCOMES.growth;
  if (n <= 27) return HOUSE_FORTUNE_OUTCOMES.blessing;
  if (n === 28) return HOUSE_FORTUNE_OUTCOMES.boon;
  if (n === 29) return HOUSE_FORTUNE_OUTCOMES.bane;
  if (n === 30) return HOUSE_FORTUNE_OUTCOMES.blessing;
  if (n <= 34) return HOUSE_FORTUNE_OUTCOMES.growth;
  if (n === 35) return HOUSE_FORTUNE_OUTCOMES.blessing;
  if (n === 36) return HOUSE_FORTUNE_OUTCOMES.boon;
  if (n <= 41) return HOUSE_FORTUNE_OUTCOMES.growth;
  return HOUSE_FORTUNE_OUTCOMES.boon;
}

/**
 * Compute all automatic modifiers and suggested pool for a House Fortune test.
 * @param {object} houseSystem
 * @param {Array<object>} [holdings]
 * @param {Array<{ id: string, name: string, role: string, statusRank: number, stewardshipRank: number }>} [members]
 */
export function computeHouseFortuneContext(houseSystem, holdings = [], members = []) {
  const resources = houseSystem?.resources ?? {};
  const lawTotal = Number(resources.law?.total ?? 0);
  const popTotal = Number(resources.population?.total ?? 0);
  const infTotal = Number(resources.influence?.total ?? 0);

  const lawMod = getLawFortuneModifier(lawTotal);
  const populationMod = getPopulationFortuneModifier(popTotal);
  const manualMod = Number(houseSystem?.fortuneModifier ?? 0);

  let holdingsMod = 0;
  const holdingDiceFormulas = [];
  let bannerHousesCount = 0;

  for (const h of holdings) {
    if (h?.type && h.type !== "holding") continue;
    const sys = h?.system ?? h;
    holdingsMod += Number(sys?.fortuneModifier ?? 0);
    const diceStr = String(sys?.fortuneDice ?? "").trim();
    if (diceStr) holdingDiceFormulas.push({ name: h.name ?? "", formula: diceStr });
    if (sys?.isBannerHouse || (sys?.resource === "power" && /vassal|bras[aã]o|banner/i.test(String(h.name ?? "")))) {
      bannerHousesCount += 1;
    }
  }

  const maxStatus = getInfluenceMaxStatus(infTotal);
  const steward = members.find((m) => m.role === "steward");
  const head = members.find((m) => m.role === "head");
  const roller = steward ?? head ?? null;

  const basePool = roller ? Math.max(1, Number(roller.statusRank ?? maxStatus)) : maxStatus;
  const bonusDice = roller ? Math.max(0, Number(roller.stewardshipRank ?? 0)) : 0;

  return {
    rollerId: roller?.id ?? "",
    rollerName: roller?.name ?? "",
    pool: basePool,
    bonusDice,
    bannerHouseDice: bannerHousesCount,
    maxStatus,
    lawMod,
    populationMod,
    holdingsMod,
    manualMod,
    totalNumericMod: lawMod + populationMod + holdingsMod + manualMod,
    holdingDiceFormulas
  };
}

/**
 * Checks whether a House actor is still blank/unedited so the automated
 * House Creator & initial resource roller remain enabled.
 * @param {object} actorLike
 * @returns {boolean}
 */
export function isHouseBlank(actorLike) {
  const sys = actorLike?.system ?? {};
  if (sys.houseCreated === true) return false;
  if (String(sys.realm ?? "").trim() !== "") return false;
  if (String(sys.realmKey ?? "").trim() !== "") return false;
  if (String(sys.liege ?? "").trim() !== "") return false;
  if (String(sys.motto ?? "").trim() !== "") return false;
  if (String(sys.founding ?? "").trim() !== "") return false;

  const resources = sys.resources ?? {};
  for (const key of HOUSE_RESOURCE_KEYS) {
    const res = resources[key];
    if (!res) continue;
    if (Number(res.base ?? 0) !== 0) return false;
    if (Number(res.modifier ?? 0) !== 0) return false;
    if (String(res.description ?? "").trim() !== "") return false;
  }

  const items = Array.isArray(actorLike?.items)
    ? actorLike.items
    : (actorLike?.items?.contents ?? []);
  if (items.length > 0) return false;

  return true;
}

/**
 * Generates a Westerosi-sounding house name.
 * @param {() => number} [rng]
 * @returns {string}
 */
export function generateHouseName(rng = Math.random) {
  const prefix = NAME_PREFIXES[Math.floor(rng() * NAME_PREFIXES.length)];
  const suffix = NAME_SUFFIXES[Math.floor(rng() * NAME_SUFFIXES.length)];
  if (prefix.toLowerCase() === suffix.toLowerCase()) {
    return `${prefix}wood`;
  }
  return `${prefix}${suffix}`;
}

/**
 * Generates a complete random House or Minor/Banner House following Chapter 6 rules.
 *
 * @param {object} [options]
 * @param {string} [options.realmKey] - Specific realm key, or omit/"random" to roll 3d6 (Table 6-1).
 * @param {"normal"|"minor"} [options.mode="normal"] - "normal" (7d6) or "minor" (5d6 Banner House).
 * @param {number} [options.playerCount=0] - Number of players adding +1d6 each (max 2 per resource).
 * @param {string} [options.foundingKey] - Specific founding key, or omit to roll 1d6 (Table 6-3).
 * @param {string} [options.liegeFoundingKey] - For minor houses: forces founding 1 era younger (p. 138).
 * @param {number|null} [options.liegeInfluenceCap=null] - For minor houses: caps starting influence (p. 138).
 * @param {() => number} [rng]
 */
export function generateRandomHouseData(options = {}, rng = Math.random) {
  const mode = options.mode === "minor" ? "minor" : "normal";
  const dicePerResource = mode === "minor" ? 5 : 7;

  const realmRoll = options.realmKey && options.realmKey in HOUSE_REALMS
    ? null
    : rollD6(3, rng).total;
  const realm = options.realmKey && options.realmKey in HOUSE_REALMS
    ? HOUSE_REALMS[options.realmKey]
    : resolveRealmByRoll(realmRoll);

  // Step 2: Starting resources (7d6 or 5d6 + realm mod, min 1)
  const rawRolls = {};
  const startingResources = {};
  for (const key of HOUSE_RESOURCE_KEYS) {
    const rolled = rollD6(dicePerResource, rng).total;
    rawRolls[key] = rolled;
    const mod = Number(realm.modifiers[key] ?? 0);
    startingResources[key] = Math.max(1, rolled + mod);
  }

  // Optional player modifications (+1d6 per player, max 2 rolls per resource)
  const playerMods = {};
  for (const key of HOUSE_RESOURCE_KEYS) playerMods[key] = 0;
  const playerCount = Math.max(0, Math.floor(Number(options.playerCount ?? 0)));
  const bonusCounts = {};
  for (const key of HOUSE_RESOURCE_KEYS) bonusCounts[key] = 0;
  for (let p = 0; p < playerCount; p++) {
    const eligible = HOUSE_RESOURCE_KEYS.filter((k) => bonusCounts[k] < 2);
    if (!eligible.length) break;
    const pick = eligible[Math.floor(rng() * eligible.length)];
    bonusCounts[pick] += 1;
    const add = rollD6(1, rng).total;
    playerMods[pick] += add;
    startingResources[pick] += add;
  }

  // Banner House rule (p. 138): starting Influence cannot exceed liege's Influence
  if (mode === "minor" && options.liegeInfluenceCap !== null && options.liegeInfluenceCap !== undefined) {
    const cap = Math.max(1, Math.floor(Number(options.liegeInfluenceCap)));
    startingResources.influence = Math.min(startingResources.influence, cap);
  }

  // Step 3: Founding & Historical Events
  let founding;
  if (mode === "minor" && options.liegeFoundingKey) {
    founding = getNextYoungerFounding(options.liegeFoundingKey);
  } else if (options.foundingKey && options.foundingKey in HOUSE_FOUNDINGS) {
    founding = HOUSE_FOUNDINGS[options.foundingKey];
  } else {
    founding = resolveFoundingByRoll(rollD6(1, rng).total);
  }

  const eventCount = Math.max(1, rollD6(1, rng).total + founding.eventMod);
  const events = [];
  const finalResources = { ...startingResources };

  for (let i = 0; i < eventCount; i++) {
    const eventRoll = rollD6(3, rng).total;
    const eventDef = resolveHistoricalEventByRoll(eventRoll);
    const modifiers = rollEventModifiers(eventDef.key, [], rng);
    for (const key of HOUSE_RESOURCE_KEYS) {
      finalResources[key] = Math.max(0, finalResources[key] + Number(modifiers[key] ?? 0));
    }
    events.push({
      index: i,
      isOrigin: i === 0,
      roll: eventRoll,
      key: eventDef.key,
      label: eventDef.label,
      description: eventDef.description,
      origin: eventDef.origin,
      modifiers
    });
  }

  const sampleMottoKey = SAMPLE_MOTTO_KEYS[Math.floor(rng() * SAMPLE_MOTTO_KEYS.length)];

  return {
    mode,
    dicePerResource,
    suggestedName: generateHouseName(rng),
    sampleMottoKey,
    realmKey: realm.key,
    realmRoll,
    realm,
    foundingKey: founding.key,
    founding,
    rawRolls,
    playerMods,
    startingResources,
    events,
    finalResources
  };
}
