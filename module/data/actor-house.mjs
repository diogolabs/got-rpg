import { GOT_CONFIG } from "../config.mjs";
import {
  getInfluenceMaxStatus,
  getLawFortuneModifier,
  getPopulationFortuneModifier
} from "../house/house-rules.mjs";

const fields = foundry.data.fields;

function buildResourcesSchema() {
  const schema = {};
  for (const key of Object.keys(GOT_CONFIG.HOUSE_RESOURCES)) {
    schema[key] = new fields.SchemaField({
      base: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      modifier: new fields.NumberField({ required: true, integer: true, initial: 0 }),
      total: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      description: new fields.StringField({ blank: true })
    });
  }
  return new fields.SchemaField(schema);
}

export class HouseDataModel extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      campaign: new fields.StringField({ blank: true }),
      realm: new fields.StringField({ blank: true }),
      realmKey: new fields.StringField({ blank: true }),
      liege: new fields.StringField({ blank: true }),
      founding: new fields.StringField({ blank: true }),
      houseCreated: new fields.BooleanField({ initial: false }),
      motto: new fields.StringField({ blank: true }),
      heraldry: new fields.StringField({ blank: true }),
      retainersNotes: new fields.StringField({ blank: true }),
      heirsNotes: new fields.StringField({ blank: true }),
      resources: buildResourcesSchema(),
      members: new fields.SchemaField({
        head: new fields.DocumentUUIDField({ required: false, nullable: true }),
        steward: new fields.DocumentUUIDField({ required: false, nullable: true }),
        heirs: new fields.ArrayField(new fields.DocumentUUIDField()),
        family: new fields.ArrayField(new fields.DocumentUUIDField()),
        retainers: new fields.ArrayField(new fields.DocumentUUIDField()),
        servants: new fields.ArrayField(new fields.DocumentUUIDField())
      }),
      memberRoles: new fields.ObjectField({ initial: {} }),
      units: new fields.ArrayField(new fields.DocumentUUIDField()),
      fortuneModifier: new fields.NumberField({ integer: true, initial: 0 }),
      notes: new fields.HTMLField({ blank: true })
    };
  }

  prepareDerivedData() {
    const items = this.parent?.items ?? [];
    for (const [resKey, res] of Object.entries(this.resources)) {
      let eventBonus = 0;
      let holdingBonus = 0;
      for (const item of items) {
        if (item.type === "event") {
          eventBonus += Number(item.system.modifiers?.[resKey] ?? 0);
        } else if (item.type === "holding" && item.system.resource === resKey) {
          holdingBonus += Number(item.system.resourceBonus ?? 0);
        }
      }
      res.total = Math.max(0, Number(res.base ?? 0) + Number(res.modifier ?? 0) + eventBonus + holdingBonus);
    }

    this.maxLordStatus = getInfluenceMaxStatus(this.resources.influence?.total ?? 0);
    this.lawFortuneModifier = getLawFortuneModifier(this.resources.law?.total ?? 0);
    this.populationFortuneModifier = getPopulationFortuneModifier(this.resources.population?.total ?? 0);
  }
}
