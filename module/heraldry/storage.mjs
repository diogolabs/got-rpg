/**
 * Tokenizer-style Foundry VTT image upload helper for generated Coats of Arms.
 * Renders the self-contained Armoria SVG to a 512x512 PNG via Canvas and uploads it
 * via Foundry's FilePicker API so actor.img receives a real persistent image path.
 */

/**
 * Sanitizes a string for safe file names.
 * @param {string} name
 * @returns {string}
 */
export function slugifyFilename(name) {
  const base = String(name ?? "house")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "house";
}

/**
 * Converts a self-contained SVG markup string into a PNG Blob using an offscreen Canvas.
 * @param {string} svgMarkup
 * @param {number} [size=512]
 * @returns {Promise<Blob>}
 */
export async function svgToPngBlob(svgMarkup, size = 512) {
  const svgBlob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
  const objectUrl = URL.createObjectURL(svgBlob);
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Failed to rasterize coat of arms SVG"));
      image.src = objectUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(img, 0, 0, size, size);

    const pngBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!pngBlob) throw new Error("Canvas could not encode PNG");
    return pngBlob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Resolves Foundry v13/v14 FilePicker implementation class.
 */
function getFilePickerImpl() {
  return foundry?.applications?.apps?.FilePicker?.implementation ?? globalThis.FilePicker;
}

/**
 * Parses a directory string like "worlds/my-world/got-heraldry" or "[s3:bucket] heraldry".
 * @param {string} rawPath
 */
export function parseStorageTarget(rawPath) {
  const trimmed = String(rawPath ?? "").trim();
  const s3Match = trimmed.match(/^\[([^:\]]+):([^\]]+)\]\s*(.*)$/);
  if (s3Match) {
    return { source: s3Match[1], bucket: s3Match[2], target: s3Match[3].replace(/^\/+|\/+$/g, "") };
  }
  const srcMatch = trimmed.match(/^\[([^\]]+)\]\s*(.*)$/);
  if (srcMatch) {
    return { source: srcMatch[1], bucket: null, target: srcMatch[2].replace(/^\/+|\/+$/g, "") };
  }
  return { source: "data", bucket: null, target: trimmed.replace(/^\/+|\/+$/g, "") };
}

/**
 * Ensures nested folders exist in Foundry storage (data, s3, or ForgeVTT).
 * @param {string} source
 * @param {string} targetPath
 * @param {object} [options]
 */
export async function ensureDirectory(source, targetPath, options = {}) {
  if (!targetPath) return;
  if (typeof globalThis.ForgeVTT !== "undefined" && globalThis.ForgeVTT?.usingTheForge && typeof globalThis.ForgeAPI !== "undefined") {
    try {
      await globalThis.ForgeAPI.call("assets/new-folder", { path: targetPath });
    } catch {
      // Ignore already-exists errors on Forge
    }
    return;
  }

  const FilePickerImpl = getFilePickerImpl();
  if (!FilePickerImpl?.createDirectory) return;

  const segments = targetPath.split("/").filter(Boolean);
  let current = "";
  for (const segment of segments) {
    current = current ? `${current}/${segment}` : segment;
    try {
      await FilePickerImpl.createDirectory(source, current, options);
    } catch (err) {
      const msg = String(err?.message ?? err ?? "");
      if (!msg.includes("EEXIST") && !msg.toLowerCase().includes("already exists")) {
        // Non-fatal: continue trying upload in case folder already exists
      }
    }
  }
}

/**
 * Resolves the default world directory for storing generated House coat of arms PNGs.
 * @returns {string}
 */
export function getDefaultHeraldryDirectory() {
  try {
    const configured = game?.settings?.get("got-rpg", "heraldryDirectory");
    if (configured && String(configured).trim()) return String(configured).trim();
  } catch {
    // Setting not registered yet
  }
  const worldId = game?.world?.id;
  return worldId ? `worlds/${worldId}/got-heraldry` : "got-heraldry";
}

/**
 * Renders an Armoria SVG to PNG and uploads it to Foundry's file storage.
 * Falls back to a data URI if upload is unavailable (e.g. user lacks FILES_UPLOAD permission).
 *
 * @param {string} svgMarkup
 * @param {{ actor?: any, directory?: string, size?: number }} [options]
 * @returns {Promise<{ path: string, uploaded: boolean, error?: string }>}
 */
export async function uploadCoatOfArmsImage(svgMarkup, options = {}) {
  const size = options.size ?? 512;
  const actor = options.actor;
  const slug = slugifyFilename(actor?.name ?? "house");
  const actorId = actor?.id ? `-${actor.id.slice(0, 6)}` : "";
  const stamp = Date.now();
  const filename = `${slug}${actorId}-${stamp}.png`;

  const FilePickerImpl = getFilePickerImpl();
  const canUpload = typeof game === "undefined" || !game?.user || game.user.can("FILES_UPLOAD");

  if (FilePickerImpl?.upload && canUpload && typeof document !== "undefined") {
    try {
      const pngBlob = await svgToPngBlob(svgMarkup, size);
      const file = new File([pngBlob], filename, { type: "image/png" });
      const { source, bucket, target } = parseStorageTarget(options.directory ?? getDefaultHeraldryDirectory());
      const pickerOpts = bucket ? { bucket } : {};

      await ensureDirectory(source, target, pickerOpts);
      const response = await FilePickerImpl.upload(source, target, file, pickerOpts, { notify: false });
      const uploadedPath = response?.path ?? (target ? `${target}/${filename}` : filename);
      return { path: uploadedPath, uploaded: true };
    } catch (err) {
      console.warn("got-rpg | Heraldry PNG upload failed, falling back to inline SVG:", err);
      return {
        path: `data:image/svg+xml;utf8,${encodeURIComponent(svgMarkup)}`,
        uploaded: false,
        error: String(err?.message ?? err)
      };
    }
  }

  return {
    path: `data:image/svg+xml;utf8,${encodeURIComponent(svgMarkup)}`,
    uploaded: false
  };
}
