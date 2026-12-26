import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { compilePack } from "@foundryvtt/foundryvtt-cli";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

const DEFAULT_ICONS = {
  weapon: "icons/svg/sword.svg",
  weaponQuality: "icons/svg/aura.svg",
  armor: "icons/svg/shield.svg",
  equipment: "icons/svg/item-bag.svg",
  poison: "icons/svg/poison.svg",
  benefit: "icons/svg/upgrade.svg",
  drawback: "icons/svg/downgrade.svg",
  holding: "icons/svg/castle.svg",
  event: "icons/svg/book.svg",
  unit: "icons/svg/combat.svg",
  mount: "icons/svg/pawprint.svg"
};

/**
 * Generates a deterministic 16-character Foundry document ID.
 * @param {string} seed
 * @returns {string}
 */
function deterministicId(seed) {
  const hash = createHash("sha256").update(seed).digest();
  let id = "";
  for (let i = 0; i < 16; i++) {
    id += ALPHABET[hash[i] % ALPHABET.length];
  }
  return id;
}

/**
 * Normalizes a source entry into a complete Foundry VTT v14 document JSON object.
 * @param {object} entry
 * @param {object} pack
 * @param {number} index
 */
function buildFoundryDocument(entry, pack, index) {
  const id = entry._id || deterministicId(`${pack.name}:${entry.name}`);
  const collectionPrefix = pack.type === "Actor" ? "actors" : "items";
  const doc = {
    _id: id,
    _key: `!${collectionPrefix}!${id}`,
    name: entry.name,
    type: entry.type,
    img: entry.img || DEFAULT_ICONS[entry.type] || "icons/svg/item-bag.svg",
    system: entry.system ?? {},
    effects: entry.effects ?? [],
    folder: entry.folder ?? null,
    sort: (index + 1) * 100,
    ownership: { default: 0 },
    flags: entry.flags ?? {}
  };

  if (pack.type === "Actor") {
    doc.items = entry.items ?? [];
    doc.prototypeToken = entry.prototypeToken ?? {
      name: entry.name,
      texture: { src: doc.img }
    };
  }

  return doc;
}

async function main() {
  const manifest = JSON.parse(readFileSync(resolve(ROOT, "system.json"), "utf8"));
  const packsRoot = resolve(ROOT, "packs");
  mkdirSync(packsRoot, { recursive: true });

  const stagingRoot = mkdtempSync(join(tmpdir(), "got-rpg-packs-"));
  let totalDocs = 0;

  try {
    for (const pack of manifest.packs) {
      const srcPath = resolve(ROOT, "src/packs", pack.name, `${pack.name}.json`);
      const entries = JSON.parse(readFileSync(srcPath, "utf8"));
      const stageDir = join(stagingRoot, pack.name);
      mkdirSync(stageDir, { recursive: true });

      entries.forEach((entry, idx) => {
        const doc = buildFoundryDocument(entry, pack, idx);
        writeFileSync(join(stageDir, `${doc._id}.json`), JSON.stringify(doc, null, 2), "utf8");
      });

      const outDir = resolve(ROOT, pack.path);
      rmSync(outDir, { recursive: true, force: true });
      mkdirSync(outDir, { recursive: true });

      await compilePack(stageDir, outDir, { log: false });
      totalDocs += entries.length;
      console.log(`Compiled pack '${pack.name}' (${pack.type}): ${entries.length} entries -> ${pack.path}`);
    }
    console.log(`Done. Compiled ${manifest.packs.length} packs (${totalDocs} total entries).`);
  } finally {
    rmSync(stagingRoot, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error("Failed to build compendium packs:", err);
  process.exit(1);
});
