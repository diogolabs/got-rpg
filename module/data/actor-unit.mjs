import { GOT_CONFIG } from "../config.mjs";

const fields = foundry.data.fields;

export class UnitDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      unitType: new fields.StringField({
        choices: Object.keys(GOT_CONFIG.UNIT_TYPES),
        initial: "infantry"
      }),
      discipline: new fields.NumberField({ integer: true, min: 0, initial: 6 }),
      training: new fields.StringField({ blank: true }),
      abilities: new fields.SchemaField({
        agility: new fields.NumberField({ integer: true, min: 0, initial: 2 }),
        athletics: new fields.NumberField({ integer: true, min: 0, initial: 2 }),
        awareness: new fields.NumberField({ integer: true, min: 0, initial: 2 }),
        endurance: new fields.NumberField({ integer: true, min: 0, initial: 2 }),
        fighting: new fields.NumberField({ integer: true, min: 0, initial: 2 }),
        marksmanship: new fields.NumberField({ integer: true, min: 0, initial: 2 }),
        warfare: new fields.NumberField({ integer: true, min: 0, initial: 2 }),
        will: new fields.NumberField({ integer: true, min: 0, initial: 2 })
      }),
      health: new fields.SchemaField({
        value: new fields.NumberField({ integer: true, min: 0, initial: 6 }),
        max: new fields.NumberField({ integer: true, min: 1, initial: 6 })
      }),
      defense: new fields.NumberField({ integer: true, min: 1, initial: 6 }),
      armorRating: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
      movement: new fields.NumberField({ integer: true, min: 1, initial: 4 }),
      damage: new fields.NumberField({ integer: true, min: 1, initial: 2 }),
      commanderUuid: new fields.DocumentUUIDField({ required: false, nullable: true }),
      disorganized: new fields.BooleanField({ initial: false }),
      routed: new fields.BooleanField({ initial: false }),
      notes: new fields.HTMLField({ blank: true })
    };
  }

  prepareDerivedData() {
    this.health.max = Math.max(1, Number(this.abilities.endurance ?? 2) * 3);
  }
}
