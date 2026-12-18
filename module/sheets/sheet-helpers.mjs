import { GOT_CONFIG } from "../config.mjs";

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

/**
 * Finds the actor ID currently holding a given unique role (e.g. "head") among valid house members.
 * @param {Record<string, string>} memberRoles
 * @param {string} roleKey
 * @param {Iterable<string>|null} [validMemberIds=null]
 * @returns {string|null}
 */
export function findRoleHolderId(memberRoles, roleKey, validMemberIds = null) {
  if (!memberRoles || typeof memberRoles !== "object") return null;
  const validSet = validMemberIds ? new Set(validMemberIds) : null;
  for (const [id, assignedRole] of Object.entries(memberRoles)) {
    if (assignedRole !== roleKey) continue;
    if (validSet && !validSet.has(id)) continue;
    return id;
  }
  return null;
}

/**
 * Assigns or clears a house role for a member, enforcing unique role constraints
 * (e.g. only one character can be the Lord/Lady of the House `"head"`).
 * @param {Record<string, string>} currentRoles
 * @param {string} actorId
 * @param {string} roleKey
 * @param {Iterable<string>|null} [validMemberIds=null]
 * @returns {{ ok: true, memberRoles: Record<string, string>, headId: string|null } | { ok: false, reason: string, holderId?: string }}
 */
export function assignHouseMemberRole(currentRoles, actorId, roleKey, validMemberIds = null) {
  const normalizedRole = typeof roleKey === "string" ? roleKey.trim() : "";
  if (normalizedRole && !(normalizedRole in GOT_CONFIG.HOUSE_ROLES)) {
    return { ok: false, reason: "invalidRole" };
  }

  const validSet = validMemberIds ? new Set(validMemberIds) : null;
  const nextRoles = {};
  if (currentRoles && typeof currentRoles === "object") {
    for (const [id, r] of Object.entries(currentRoles)) {
      if (validSet && !validSet.has(id)) continue;
      if (r && r in GOT_CONFIG.HOUSE_ROLES) {
        nextRoles[id] = r;
      }
    }
  }

  if (normalizedRole && GOT_CONFIG.HOUSE_ROLES[normalizedRole]?.unique) {
    const existingHolderId = findRoleHolderId(nextRoles, normalizedRole, validSet);
    if (existingHolderId && existingHolderId !== actorId) {
      return { ok: false, reason: "uniqueRoleTaken", holderId: existingHolderId };
    }
  }

  if (normalizedRole) {
    nextRoles[actorId] = normalizedRole;
  } else {
    delete nextRoles[actorId];
  }

  const headId = findRoleHolderId(nextRoles, "head", validSet);
  return { ok: true, memberRoles: nextRoles, headId };
}
