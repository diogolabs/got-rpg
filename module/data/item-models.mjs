import { GOT_CONFIG } from "../config.mjs";

const fields = foundry.data.fields;

export class WeaponDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      description: new fields.HTMLField({ blank: true }),
      abilityKey: new fields.StringField({
        choices: Object.keys(GOT_CONFIG.ABILITIES),
        initial: "fighting"
      }),
      specialtyKey: new fields.StringField({ blank: true }),
      training: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
      damageFormula: new fields.StringField({ initial: "athletics" }),
      qualities: new fields.ArrayField(
        new fields.StringField({ choices: Object.keys(GOT_CONFIG.WEAPON_QUALITIES) })
      ),
      reach: new fields.StringField({ blank: true }),
      equippedState: new fields.StringField({
        choices: Object.keys(GOT_CONFIG.EQUIPPED_STATES),
        initial: "unequipped"
      }),
      cost: new fields.StringField({ blank: true }),
      weight: new fields.NumberField({ min: 0, initial: 0 })
    };
  }
}

export class ArmorDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      description: new fields.HTMLField({ blank: true }),
      rating: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
      penalty: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
      bulk: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
      qualities: new fields.ArrayField(
        new fields.StringField({ choices: Object.keys(GOT_CONFIG.ARMOR_QUALITIES) })
      ),
      equipped: new fields.BooleanField({ initial: false }),
      cost: new fields.StringField({ blank: true }),
      weight: new fields.NumberField({ min: 0, initial: 0 })
    };
  }
}

export class EquipmentDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      description: new fields.HTMLField({ blank: true }),
      quantity: new fields.NumberField({ integer: true, min: 0, initial: 1 }),
      cost: new fields.StringField({ blank: true }),
      weight: new fields.NumberField({ min: 0, initial: 0 })
    };
  }
}

export class PoisonDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      description: new fields.HTMLField({ blank: true }),
      delivery: new fields.StringField({ blank: true }),
      virulence: new fields.NumberField({ integer: true, min: 0, initial: 3 }),
      frequency: new fields.StringField({ blank: true }),
      toxicity: new fields.NumberField({ integer: true, min: 0, initial: 3 }),
      diagnosis: new fields.NumberField({ integer: true, min: 0, initial: 9 }),
      effects: new fields.StringField({ blank: true }),
      recovery: new fields.StringField({ blank: true }),
      doses: new fields.NumberField({ integer: true, min: 0, initial: 1 }),
      cost: new fields.StringField({ blank: true })
    };
  }
}

export class BenefitDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      description: new fields.HTMLField({ blank: true }),
      category: new fields.StringField({ blank: true }),
      requirements: new fields.StringField({ blank: true })
    };
  }
}

export class DrawbackDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      description: new fields.HTMLField({ blank: true }),
      requirements: new fields.StringField({ blank: true }),
      isFlaw: new fields.BooleanField({ initial: false }),
      flawAbilityKey: new fields.StringField({ blank: true })
    };
  }
}

export class HoldingDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      description: new fields.HTMLField({ blank: true }),
      resource: new fields.StringField({
        choices: Object.keys(GOT_CONFIG.HOUSE_RESOURCES),
        initial: "lands"
      }),
      investment: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
      buildTime: new fields.StringField({ blank: true }),
      resourceBonus: new fields.NumberField({ integer: true, initial: 0 }),
      fortuneDice: new fields.StringField({ blank: true }),
      fortuneModifier: new fields.NumberField({ integer: true, initial: 0 })
    };
  }
}

export class EventDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const modifiersSchema = {};
    for (const key of Object.keys(GOT_CONFIG.HOUSE_RESOURCES)) {
      modifiersSchema[key] = new fields.NumberField({ integer: true, initial: 0 });
    }
    return {
      description: new fields.HTMLField({ blank: true }),
      modifiers: new fields.SchemaField(modifiersSchema)
    };
  }
}
