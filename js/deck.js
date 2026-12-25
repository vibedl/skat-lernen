// Kartendeck: 32 Karten (Skatblatt), französisch oder deutsch, extra groß dargestellt
import { h, shuffle } from "./ui.js";

// Vier-Farben-Darstellung: jede Farbe hat eine eigene Farbe – leichter zu unterscheiden
export const BLAETTER = {
  franzoesisch: {
    name: "Französisches Blatt",
    farben: [
      { id: "kreuz", name: "Kreuz", symbol: "♣", css: "kreuz" },
      { id: "pik", name: "Pik", symbol: "♠", css: "pik" },
      { id: "herz", name: "Herz", symbol: "♥", css: "herz" },
      { id: "karo", name: "Karo", symbol: "♦", css: "karo" },
    ],
    werte: ["7", "8", "9", "10", "B", "D", "K", "A"],
    wertNamen: { B: "Bube", D: "Dame", K: "König", A: "Ass" },
  },
  deutsch: {
    name: "Deutsches Blatt",
    farben: [
      { id: "kreuz", name: "Eichel", symbol: "", svg: '<path d="M4.5 10.5C4.5 6.4 7.8 3.5 12 3.5s7.5 2.9 7.5 7z"/><path d="M6.5 11.5h11c0 5.6-2.4 9.5-5.5 9.5s-5.5-3.9-5.5-9.5z"/><rect x="11" y="0.5" width="2" height="4" rx="1"/>', css: "eichel" },
      { id: "pik", name: "Grün", symbol: "", svg: '<path d="M12 1.5c5.5 4.3 7.5 8.4 7.5 12.3a7.5 7.5 0 0 1-15 0c0-3.9 2-8 7.5-12.3z"/><path d="M12 7.5v15" stroke="#FFFDF9" stroke-width="1.3" fill="none"/>', css: "gruen" },
      { id: "herz", name: "Rot", symbol: "", svg: '<path d="M12 21.5S3.5 16 3.5 9.8A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.8C20.5 16 12 21.5 12 21.5z"/>', css: "rot" },
      { id: "karo", name: "Schellen", symbol: "", svg: '<rect x="11" y="1" width="2" height="4" rx="1"/><circle cx="12" cy="13.5" r="8.5"/><path d="M3.8 12.5h16.4" stroke="#FFFDF9" stroke-width="1.6" fill="none"/><circle cx="12" cy="17.5" r="1.8" fill="#FFFDF9"/>', css: "schellen" },
    ],
    werte: ["7", "8", "9", "10", "U", "O", "K", "A"],
    wertNamen: { U: "Unter", O: "Ober", K: "König", A: "Daus" },
  },
};

/** Rang 0 (Sieben) … 7 (Ass) – gleich für beide Blätter, damit Spiele blattunabhängig sind */
export function neuesDeck(blatt = "franzoesisch") {
  const b = BLAETTER[blatt];
  const karten = [];
  b.farben.forEach((farbe, fi) => {
    b.werte.forEach((wert, rang) => {
      karten.push({ id: `${farbe.id}-${rang}`, farbe: farbe.id, farbIndex: fi, rang, wert, blatt });
    });
  });
  return shuffle(karten);
}

export function kartenName(k) {
  const b = BLAETTER[k.blatt];
  const farbe = b.farben[k.farbIndex].name;
  return `${farbe} ${b.wertNamen[k.wert] ?? k.wert}`;
}

export const istBild = (k) => k.rang >= 4 && k.rang <= 6; // Bube/Dame/König bzw. Unter/Ober/König

/** Farbzeichen als gezeichnete Form – sieht auf jedem Gerät gleich aus (keine Emoji-Darstellung). Kasten 24 × 24. */
const FORM = {
  kreuz: '<path d="M12 2.2a4.7 4.7 0 0 1 4.1 7 4.7 4.7 0 1 1-2.9 8.2c.2 1.9 1 3.3 2.6 4.4H8.2c1.6-1.1 2.4-2.5 2.6-4.4a4.7 4.7 0 1 1-2.9-8.2 4.7 4.7 0 0 1 4.1-7z"/>',
  pik: '<path d="M12 1.8c2.6 4.4 9 7.3 9 12.3a4.6 4.6 0 0 1-7.8 3.3c.2 1.9 1 3.3 2.6 4.4H8.2c1.6-1.1 2.4-2.5 2.6-4.4A4.6 4.6 0 0 1 3 14.100c0-5 6.400-7.900 9-12.300z"/>',
  herz: '<path d="M12 21.600C8 17.200 2.400 13.300 2.400 8.100A5 5 0 0 1 12 6.300a5 5 0 0 1 9.600 1.800c0 5.200-5.600 9.100-9.600 13.500z"/>',
  karo: '<path d="M12 1.800c2.200 3.900 4.900 7.200 8.200 10.200-3.300 3-6 6.300-8.200 10.200C9.800 18.300 7.100 15 3.800 12 7.100 9 9.800 5.700 12 1.800z"/>',
};
/** Farbzeichen als Element */
export function farbSymbol(f) {
  const el = h("span.farbsymbol", { "aria-hidden": "true" });
  el.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor">${f.svg ?? FORM[f.id]}</svg>`;
  return el;
}

/* ---------------------------------------------------------------- Kartenbilder (Kasten 100 × 140) */
const zeichen = (id, x, y, g, um = false) => `<g transform="translate(${x} ${y})${um ? " rotate(180)" : ""} scale(${g / 24}) translate(-12 -12)">${FORM[id]}</g>`;
const PLAETZE = {
  0: [[39, 30], [61, 30], [50, 50], [39, 70], [61, 70], [39, 110], [61, 110]],
  1: [[39, 30], [61, 30], [50, 50], [39, 70], [61, 70], [50, 90], [39, 110], [61, 110]],
  2: [[39, 28], [61, 28], [39, 56], [61, 56], [50, 70], [39, 84], [61, 84], [39, 112], [61, 112]],
  3: [[39, 28], [61, 28], [50, 42], [39, 56], [61, 56], [39, 84], [61, 84], [50, 98], [39, 112], [61, 112]],
};
const GOLD = "#d8a531", HAUT = "#f3d3ae", TINTE = "#241c17";
/** Halbe Figur (obere Hälfte, y 14–70); die untere ist die gedrehte Kopie. */
function figur(rang) {
  const kopf = `<path d="M45.500 43h9v7h-9z" fill="#e6bd93"/><ellipse cx="50" cy="35.500" rx="8.600" ry="10.300" fill="${HAUT}"/>`;
  const gesicht = `<g stroke="${TINTE}" stroke-width="1.100" stroke-linecap="round" fill="none"><path d="M44.600 32.400q1.600-1.200 3.200 0M52.200 32.400q1.600-1.200 3.200 0M50 34.500v3.600l-1.300.6"/></g><circle cx="46.300" cy="34.600" r=".95" fill="${TINTE}"/><circle cx="53.700" cy="34.600" r=".95" fill="${TINTE}"/>`;
  const rock = `<path d="M24 71c0-13 7-20 19-23l7 7 7-7c12 3 19 10 19 23z" fill="currentColor"/><path d="M43 48l7 23 7-23-7 7z" fill="${GOLD}"/><path d="M31 71c0-8 2-13 7-17M69 71c0-8-2-13-7-17" stroke="${GOLD}" stroke-width="2.200" fill="none"/><g fill="#fdfaf2"><circle cx="50" cy="61" r="1.500"/><circle cx="50" cy="67" r="1.500"/></g>`;
  if (rang === 6) return `${rock}<path d="M71 20v51" stroke="${GOLD}" stroke-width="2.400"/><circle cx="71" cy="20" r="3.600" fill="${GOLD}"/>${kopf}<path d="M40.500 35c-1 12 3.500 19 9.500 19s10.500-7 9.500-19c-1.500 4.500-4 5.500-9.500 5.500S42 39.500 40.500 35z" fill="#7a4a26"/><path d="M46.600 43.200q3.400 2 6.800 0" stroke="#f3d3ae" stroke-width="1.300" fill="none" stroke-linecap="round"/>${gesicht}<path d="M39.500 28.500V16l5.300 5L50 13.500l5.200 7.500 5.300-5v12.500q-10.500-3.500-21 0z" fill="${GOLD}" stroke="${TINTE}" stroke-width=".8" stroke-linejoin="round"/><circle cx="50" cy="22.500" r="1.700" fill="currentColor"/>`;
  if (rang === 5) return `<path d="M50 20c-9 0-13 6-13 14 0 9-2 13-5 18h36c-3-5-5-9-5-18 0-8-4-14-13-14z" fill="#9a5a22"/>${rock}${kopf}<path d="M41 34c0-7 4-10 9-10s9 3 9 10c-3-2-6-4-9-6-3 2-6 4-9 6z" fill="#9a5a22"/>${gesicht}<path d="M47.200 41q2.800 2.200 5.600 0-2.800-1.600-5.600 0z" fill="#b8321f"/><path d="M41 24.500q9-7.500 18 0l-1.500-6.500-4 3L50 15l-3.500 6-4-3z" fill="${GOLD}" stroke="${TINTE}" stroke-width=".7" stroke-linejoin="round"/><g transform="translate(30 45)"><path d="M0 4q3 9 1 20" stroke="#3f7a4d" stroke-width="1.600" fill="none"/><g fill="#fdfaf2" stroke="${TINTE}" stroke-width=".5"><circle cx="0" cy="-3.300" r="2.700"/><circle cx="3.200" cy="0" r="2.700"/><circle cx="0" cy="3.300" r="2.700"/><circle cx="-3.200" cy="0" r="2.700"/></g><circle r="2" fill="${GOLD}"/></g>`;
  return `${rock}${kopf}<path d="M41.200 30c-1.700 5-1.700 10-4 14 4 1 6-.5 6.600-3zM58.800 30c1.700 5 1.700 10 4 14-4 1-6-.5-6.600-3z" fill="#c98a35"/>${gesicht}<path d="M46.800 41.300q3.200 2.300 6.400 0" stroke="#a8432c" stroke-width="1.300" fill="none" stroke-linecap="round"/><path d="M38.500 29c-1-9 5-13.500 12.500-13.500 7 0 11.500 4.500 10.500 13.500-7-3-16-3-23 0z" fill="currentColor"/><path d="M38 29.500q12-5 24 0v-3.200q-12-4.600-24 0z" fill="${GOLD}"/><path d="M58 19c5-6 11-6.500 15-4-4 .8-6 4.500-13 7.500z" fill="#fdfaf2" stroke="${TINTE}" stroke-width=".7"/><path d="M30 24v47" stroke="#8a6a3a" stroke-width="2"/><path d="M30 14l3.400 8-3.400 5-3.400-5z" fill="#cfd4d6" stroke="${TINTE}" stroke-width=".6"/>`;
}
const bildSpeicher = new Map();
function kartenBild(k) {
  const key = `${k.farbe}-${k.rang}`;
  let s = bildSpeicher.get(key);
  if (s) return s;
  if (k.rang === 7) s = `<g fill="currentColor">${zeichen(k.farbe, 50, 70, 50)}</g>`;
  else if (PLAETZE[k.rang]) s = `<g fill="currentColor">${PLAETZE[k.rang].map(([x, y]) => zeichen(k.farbe, x, y, 16, y > 71)).join("")}</g>`;
  else {
    const halb = figur(k.rang);
    s = `<rect x="27" y="12" width="46" height="116" rx="3" fill="#fff8e6" stroke="currentColor" stroke-width="1.200"/><svg x="27.600" y="12.600" width="44.800" height="57.400" viewBox="24 12.600 52 57.400" preserveAspectRatio="xMidYMax slice">${halb}</svg><g transform="rotate(180 50 70)"><svg x="27.600" y="12.600" width="44.800" height="57.400" viewBox="24 12.600 52 57.400" preserveAspectRatio="xMidYMax slice">${halb}</svg></g><path d="M27 70h46" stroke="${GOLD}" stroke-width="1.600"/>`;
  }
  s = `<svg viewBox="0 0 100 140" aria-hidden="true">${s}</svg>`;
  bildSpeicher.set(key, s);
  return s;
}

/** Karte als Element. verdeckt=true zeigt die Rückseite. */
export function karteElement(k, { verdeckt = false, tag = "div" } = {}) {
  if (verdeckt || !k) return h(`${tag}.karte.rueckseite`, { "aria-label": "Verdeckte Karte" });
  const f = BLAETTER[k.blatt].farben[k.farbIndex];
  const bild = h(`span.bild${istBild(k) ? ".figur" : ""}`);
  bild.innerHTML = kartenBild(k);
  const el = h(`${tag}.karte.${f.css}`, { "aria-label": kartenName(k) }, bild,
    h("span.ecke", {}, h("i", { text: k.wert }), farbSymbol(f)), h("span.ecke.unten", {}, h("i", { text: k.wert }), farbSymbol(f)));
  if (tag !== "button") el.setAttribute("role", "img");
  return el;
}
