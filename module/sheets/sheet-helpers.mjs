/**
 * Normalizes form submission data for CharacterSheetV2.
 * Converts indexed specialty objects (e.g. `{ "0": { key, rank } }`) back into
 * ordered arrays so Foundry's ArrayField schema validation succeeds.
 * @param {object} submitData
 * @returns {object}
 */
export function normalizeCharacterSubmitData(submitData) {
  const abilities = submitData?.system?.abilities;
  if (!abilities || typeof abilities !== "object") return submitData;

  for (const ability of Object.values(abilities)) {
    if (!ability || typeof ability !== "object") continue;
    const specs = ability.specialties;
    if (specs && typeof specs === "object" && !Array.isArray(specs)) {
      const sortedKeys = Object.keys(specs).sort((a, b) => Number(a) - Number(b));
      ability.specialties = sortedKeys.map((k) => {
        const entry = specs[k] ?? {};
        return {
          key: String(entry.key ?? ""),
          label: String(entry.label ?? ""),
          rank: Number(entry.rank ?? 1)
        };
      });
    }
  }

  return submitData;
}
