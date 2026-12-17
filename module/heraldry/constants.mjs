export const DEFAULT_SHIELD = "heater";
export const DEFAULT_GRADIENT = "backlight";
export const DEFAULT_DIAPER = "no";
export const DEFAULT_BORDER = "#333333";
export const DEFAULT_BORDER_WIDTH = 1;
export const DEFAULT_ZOOM = 1;

export const DEFAULT_COLORS = {
  argent: "#fafafa",
  or: "#ffe066",
  gules: "#d7374a",
  sable: "#333333",
  azure: "#377cd7",
  vert: "#26c061",
  purpure: "#522d5b",
  carnation: "#eabfa2",
  celeste: "#96c8fa",
  "cendrée": "#777777",
  murrey: "#85185b",
  sanguine: "#b63a3a",
  "tenné": "#cc7f19"
};

export const DEFAULT_TINCTURES = {
  field: { metals: 32, colours: 49, stains: 1, patterns: 14 },
  division: { metals: 35, colours: 49, stains: 1, patterns: 8 },
  charge: { metals: 16, colours: 24, stains: 1, patterns: 0 },
  metals: { argent: 3, or: 2 },
  colours: { gules: 5, azure: 4, sable: 3, purpure: 3, vert: 2, carnation: 0, celeste: 0, "cendrée": 0 },
  stains: { murrey: 1, sanguine: 1, "tenné": 1 },
  patterns: {
    semy: 8,
    ermine: 6,
    vair: 4,
    counterVair: 1,
    vairInPale: 1,
    vairEnPointe: 2,
    vairAncien: 2,
    potent: 2,
    counterPotent: 1,
    potentInPale: 1,
    potentEnPointe: 1,
    chequy: 8,
    lozengy: 5,
    fusily: 2,
    pally: 8,
    barry: 10,
    gemelles: 1,
    bendy: 8,
    bendySinister: 4,
    palyBendy: 2,
    barryBendy: 1,
    pappellony: 2,
    pappellony2: 3,
    scaly: 1,
    plumetty: 1,
    masoned: 6,
    fretty: 3,
    grillage: 1,
    chainy: 1,
    maily: 2,
    honeycombed: 1
  }
};

export const GRADIENT_DEFS = {
  no: "",
  luster: `<linearGradient id="got_grad_luster" x1="0%" y1="100%" x2="95%" y2="10%">
    <stop stop-color="#000" stop-opacity=".3" offset="0"/>
    <stop stop-color="#ccc" stop-opacity="0" offset=".8"/>
    <stop stop-color="#fff" stop-opacity=".2" offset="1"/>
  </linearGradient>`,
  spotlight: `<radialGradient id="got_grad_spotlight" cx="35%" cy="35%" r="100%">
    <stop stop-color="#fff" stop-opacity=".3" offset="0"/>
    <stop stop-color="#fff" stop-opacity=".15" offset=".2"/>
    <stop stop-color="#000" stop-opacity="0" offset=".7"/>
  </radialGradient>`,
  backlight: `<radialGradient id="got_grad_backlight" cx="100%" cy="100%" r="150%">
    <stop stop-color="#fff" stop-opacity=".3" offset="0"/>
    <stop stop-color="#fff" stop-opacity=".15" offset=".25"/>
    <stop stop-color="#000" stop-opacity="0" offset="1"/>
  </radialGradient>`,
  brink: `<linearGradient id="got_grad_brink" x1="0%" y1="100%" x2="100%" y2="100%">
    <stop stop-color="#fff" stop-opacity=".3" offset="0"/>
    <stop stop-color="#000" stop-opacity=".2" offset=".5"/>
  </linearGradient>`
};

export const DIAPER_DEFS = {
  no: "",
  sulzbach: `<pattern id="got_diaper_sulzbach" width=".101" height=".101" viewBox="0 0 100 100" patternTransform="rotate(45)">
    <g fill="#000" stroke="none" opacity=".08">
      <circle cx="50" cy="50" r="6"/><circle cx="0" cy="0" r="6"/><circle cx="100" cy="0" r="6"/><circle cx="100" cy="100" r="6"/><circle cx="0" cy="100" r="6"/>
    </g>
    <g fill="none" stroke="#000" stroke-width="4" opacity=".08">
      <path d="m6 80v-60"/><path d="m20 6h60"/><path d="m94 20v60"/><path d="m80 94h-60"/>
      <path d="m6 6c11.787 2.9106 18.776 10.599 22 22-13.205-3.8261-19.647-11.696-22-22z"/>
      <path d="m28 72c-2.9106 11.787-10.599 18.776-22 22 3.8261-13.205 11.696-19.647 22-22z"/>
      <path d="m94 6c-2.9106 11.787-10.599 18.776-22 22 3.8261-13.205 11.696-19.647 22-22z"/>
      <path d="m72 72c11.787 2.9106 18.776 10.599 22 22-13.205-3.8261-19.647-11.696-22-22z"/>
    </g>
  </pattern>`,
  sennwald: `<pattern id="got_diaper_sennwald" width=".101" height=".101" viewBox="0 0 100 100" patternTransform="rotate(45)">
    <g fill="none" stroke="#000" opacity=".2">
      <path d="M6 6 h88 v88 H6 z"/>
      <path d="M29.8 47c-22.6 1-9.3 35.9 10 23.5-2.6 19 32.2 21.8 25.8-4.4 21 7.7 30.5-26.4 4-24.4C92 21.7 44.4 4.3 47.6 31.2 45 7.4 3.3 26.5 30 46.9z"/>
      <path d="M59.6 45a11 10.5 38.5 11-19 9.5 11 10.5 38.5 1119-9.4z"/>
    </g>
  </pattern>`,
  tessellation: `<pattern id="got_diaper_tessellation" width=".125" height=".125" viewBox="0 0 84 84">
    <path fill="#222" opacity=".1" stroke-width="2" fill-rule="evenodd" d="M84 23c-4.417 0-8-3.584-8-7.998V8h-7.002C64.58 8 61 4.42 61 0H23c0 4.417-3.584 8-7.998 8H8v7.002C8 19.42 4.42 23 0 23v38c4.417 0 8 3.584 8 7.998V76h7.002C19.42 76 23 79.58 23 84h38c0-4.417 3.584-8 7.998-8H76v-7.002C76 64.58 79.58 61 84 61V23zM59.05 83H43V66.95c5.054-.5 9-4.764 9-9.948V52h5.002c5.18 0 9.446-3.947 9.95-9H83v16.05c-5.054.5-9 4.764-9 9.948V74h-5.002c-5.18 0-9.446 3.947-9.95 9zm-34.1 0H41V66.95c-5.053-.502-9-4.768-9-9.948V52h-5.002c-5.184 0-9.447-3.946-9.95-9H1v16.05c5.053.502 9 4.768 9 9.948V74h5.002c5.184 0 9.447 3.946 9.95 9zm0-82H41v16.05c-5.054.5-9 4.764-9 9.948V32h-5.002c-5.18 0-9.446 3.947-9.95 9H1V24.95c5.054-.5 9-4.764 9-9.948V10h5.002c5.18 0 9.446-3.947 9.95-9zm34.1 0H43v16.05c5.053.502 9 4.768 9 9.948V32h5.002c5.184 0 9.447 3.946 9.95 9H83V24.95c-5.053-.502-9-4.768-9-9.948V10h5.002c-5.184 0-9.447-3.946-9.95-9zM50 50v7.002C50 61.42 46.42 65 42 65c-4.417 0-8-3.584-8-7.998V50h-7.002C22.58 50 19 46.42 19 42c0-4.417 3.584-8 7.998-8H34v-7.002C34 22.58 37.58 19 42 19c4.417 0 8 3.584 8 7.998V34h7.002C61.42 34 65 37.58 65 42c0 4.417-3.584 8-7.998 8H50z"/>
  </pattern>`,
  nourse: `<pattern id="got_diaper_nourse" width=".25" height=".25" viewBox="0 0 26 26">
    <g fill="none" stroke="#000" stroke-width="1" opacity=".06">
      <path d="M26 1h-.2A25 25 0 001 26M25.2 26A25 25 0 000 1"/>
      <path d="M1 0v.2a25 25 0 0025 25"/>
      <path d="M0 25.2h.2A25 25 0 0025.2 0"/>
      <path stroke-width=".4" d="M10.5 10.6h5v5h-5z"/>
      <path stroke-width=".5" d="M11 10c0-3.2 4.1-3.2 4 0M15 16.2c0 3.4-4 3.3-4 0M16.2 11c3.2.2 3.1 4.3 0 4.1M9.9 15.1c-3.3 0-3.3-4 0-4"/>
    </g>
  </pattern>`
};

export const PATTERN_SIZES = ["standard", "small", "smaller", "smallest", "big", "bigger"];
