const fields = foundry.data.fields;

export class MountDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      abilities: new fields.SchemaField({
        agility: new fields.NumberField({ integer: true, min: 0, initial: 3 }),
        athletics: new fields.NumberField({ integer: true, min: 0, initial: 4 }),
        awareness: new fields.NumberField({ integer: true, min: 0, initial: 3 }),
        endurance: new fields.NumberField({ integer: true, min: 0, initial: 4 }),
        fighting: new fields.NumberField({ integer: true, min: 0, initial: 2 }),
        will: new fields.NumberField({ integer: true, min: 0, initial: 2 })
      }),
      health: new fields.SchemaField({
        value: new fields.NumberField({ integer: true, min: 0, initial: 12 }),
        max: new fields.NumberField({ integer: true, min: 1, initial: 12 })
      }),
      defense: new fields.NumberField({ integer: true, min: 1, initial: 10 }),
      armorRating: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
      movement: new fields.NumberField({ integer: true, min: 1, initial: 8 }),
      riderUuid: new fields.DocumentUUIDField({ required: false, nullable: true }),
      notes: new fields.HTMLField({ blank: true })
    };
  }

  prepareDerivedData() {
    this.health.max = Math.max(1, Number(this.abilities.endurance ?? 4) * 3);
  }
}
