export function ra(array, random = Math.random) {
  return array[Math.floor(random() * array.length)];
}

export function rw(object, save = true, random = Math.random) {
  const cached = Reflect.get(object, "array");
  if (Array.isArray(cached)) return ra(cached, random);

  const array = [];
  for (const key in object) {
    for (let i = 0; i < object[key]; i++) {
      array.push(key);
    }
  }

  if (save) {
    Object.defineProperty(object, "array", {
      enumerable: false,
      configurable: true,
      writable: false,
      value: array
    });
  }

  return ra(array, random);
}

export function P(probability, random = Math.random) {
  return random() < probability;
}

export function capitalize(str) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : "";
}

export function round(n, precision = 2) {
  const factor = 10 ** precision;
  return Math.round(n * factor) / factor;
}

export function randomChoices(random) {
  return {
    P: (probability) => P(probability, random),
    rw: (object, save = true) => rw(object, save, random)
  };
}

export function escapeXml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/**
 * Converts camelCase Armoria keys (e.g. "wolfRampant", "perBendSinister")
 * into readable labels ("Wolf Rampant", "Per Bend Sinister").
 */
export function humanizeKey(key) {
  if (!key) return "";
  return String(key)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([a-zA-Z])(\d)/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());
}
