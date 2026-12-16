import { GOT_CONFIG } from "../config.mjs";
import { computeCharacterDerivedStats } from "./derived-math.mjs";

const fields = foundry.data.fields;

function buildAbilitiesSchema() {
  const schema = {};
  for (const key of Object.keys(GOT_CONFIG.ABILITIES)) {
    schema[key] = new fields.SchemaField({
      rank: new fields.NumberField({ required: true, integer: true, min: 0, initial: 2 }),
      modifier: new fields.NumberField({ required: true, integer: true, initial: 0 }),
      specialties: new fields.ArrayField(
        new fields.SchemaField({
          key: new fields.StringField({ required: true, blank: true }),
          label: new fields.StringField({ required: true, blank: true }),
          rank: new fields.NumberField({ required: true, integer: true, min: 0, initial: 1 })
        })
      )
    });
  }
  return new fields.SchemaField(schema);
}

export class CharacterDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      abilities: buildAbilitiesSchema(),
      age: new fields.NumberField({ required: true, integer: true, min: 0, initial: 20 }),
      gender: new fields.StringField({ blank: true }),
      playerName: new fields.StringField({ blank: true }),
      motto: new fields.StringField({ blank: true }),
      otherLanguages: new fields.StringField({ blank: true }),
      house: new fields.DocumentUUIDField({ required: false, nullable: true }),
      destiny: new fields.SchemaField({
        current: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
        max: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
        invested: new fields.NumberField({ integer: true, min: 0, initial: 0 })
      }),
      experience: new fields.SchemaField({
        total: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
        spent: new fields.NumberField({ integer: true, min: 0, initial: 0 })
      }),
      glory: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
      combat: new fields.SchemaField({
        health: new fields.SchemaField({
          value: new fields.NumberField({ integer: true, min: 0, initial: 6 }),
          max: new fields.NumberField({ integer: true, min: 1, initial: 6 }),
          modifier: new fields.NumberField({ integer: true, initial: 0 })
        }),
        combatDefense: new fields.NumberField({ integer: true, min: 1, initial: 6 }),
        combatDefenseBonus: new fields.NumberField({ integer: true, initial: 0 }),
        armorRating: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
        armorRatingBonus: new fields.NumberField({ integer: true, initial: 0 }),
        armorPenalty: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
        bulk: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
        injuries: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
        wounds: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
        fatigue: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
        movement: new fields.SchemaField({
          base: new fields.NumberField({ integer: true, min: 1, initial: 4 }),
          modifier: new fields.NumberField({ integer: true, initial: 0 }),
          total: new fields.NumberField({ integer: true, min: 1, initial: 4 }),
          sprint: new fields.NumberField({ integer: true, min: 1, initial: 16 })
        })
      }),
      intrigue: new fields.SchemaField({
        composure: new fields.SchemaField({
          value: new fields.NumberField({ integer: true, min: 0, initial: 6 }),
          max: new fields.NumberField({ integer: true, min: 1, initial: 6 }),
          modifier: new fields.NumberField({ integer: true, initial: 0 })
        }),
        intrigueDefense: new fields.NumberField({ integer: true, min: 1, initial: 6 }),
        intrigueDefenseBonus: new fields.NumberField({ integer: true, initial: 0 }),
        victories: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
        frustration: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
        disposition: new fields.StringField({
          choices: Object.keys(GOT_CONFIG.DISPOSITIONS),
          initial: "indifferent"
        })
      }),
      wealth: new fields.SchemaField({
        goldDragons: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
        silverStags: new fields.NumberField({ integer: true, min: 0, initial: 0 }),
        copperPennies: new fields.NumberField({ integer: true, min: 0, initial: 0 })
      }),
      possessions: new fields.HTMLField({ blank: true }),
      appearance: new fields.SchemaField({
        height: new fields.StringField({ blank: true }),
        weight: new fields.StringField({ blank: true }),
        eyes: new fields.StringField({ blank: true }),
        hair: new fields.StringField({ blank: true }),
        distinguishingMarks: new fields.StringField({ blank: true }),
        details: new fields.StringField({ blank: true })
      }),
      penalties: new fields.SchemaField({
        testModifier: new fields.NumberField({ integer: true, initial: 0 }),
        dicePenalty: new fields.NumberField({ integer: true, initial: 0 }),
        intrigueModifier: new fields.NumberField({ integer: true, initial: 0 })
      }),
      bio: new fields.SchemaField({
        virtue: new fields.StringField({ blank: true }),
        vice: new fields.StringField({ blank: true }),
        motivation: new fields.StringField({ blank: true }),
        goal: new fields.StringField({ blank: true }),
        personalityNotes: new fields.StringField({ blank: true }),
        allies: new fields.HTMLField({ blank: true }),
        enemies: new fields.HTMLField({ blank: true }),
        oaths: new fields.HTMLField({ blank: true }),
        obligations: new fields.HTMLField({ blank: true }),
        history: new fields.HTMLField({ blank: true })
      })
    };
  }

  prepareDerivedData() {
    computeCharacterDerivedStats(this, this.parent?.items ?? []);
  }
}
