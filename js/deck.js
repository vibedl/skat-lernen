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
export const FORM = {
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

/* ---------------------------------------------------------------- Kartenbilder (Kasten 100 × 140)
   Zahlen und Asse: ein großes Farbzeichen mit dem Wert darin. Bilder: Karte ganz in der Farbe, Figur doppelt (oben und gedreht unten). */
const zeichen = (id, x, y, g) => `<g transform="translate(${x} ${y}) scale(${g / 24}) translate(-12 -12)">${FORM[id]}</g>`;
export const farbForm = (id) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${FORM[id]}</svg>`;
const GELB = "#ffc21a", HAUT = "#ffd3b0", TINTE = "#24103a", WEISS = "#fff";
const auge = (x, y) => `<circle cx="${x}" cy="${y}" r="3.700" fill="${WEISS}"/><circle cx="${x + 0.9}" cy="${y}" r="2" fill="${TINTE}"/>`;
/** Halbe Figur, Blick nach rechts; Mitte bei x = 60, Unterkante y = 70. */
function figur(rang, id) {
  const kragen = `<path d="M46 60l14 12 14-12 6 4-20 20-20-20z" fill="${GELB}"/>`;
  if (rang === 6) return `<path d="M22 72c0-15 14-22 38-22s38 7 38 22z" fill="${WEISS}"/><path d="M22 72c0-7 3-12 9-15l8 15zM98 72c0-7-3-12-9-15l-8 15z" fill="${GELB}"/>
    <rect x="42" y="20" width="36" height="34" rx="16" fill="${HAUT}"/><path d="M38 34h7c1 6 5 7 15 7s14-1 15-7h7c2 18-6 32-22 32S36 52 38 34z" fill="${TINTE}"/><path d="M53 46h14a7 7 0 0 1-14 0z" fill="#ff5a4e"/>
    ${auge(52, 32)}${auge(68, 32)}<path d="M36 24V3l12 9L60 0l12 12 12-9v21z" fill="${GELB}"/><g fill="${TINTE}"><circle cx="48" cy="18" r="2"/><circle cx="60" cy="18" r="2.600"/><circle cx="72" cy="18" r="2"/></g>`;
  if (rang === 5) return `<path d="M60 4C40 4 30 18 31 36c0 12-5 20-9 28h76c-4-8-9-16-9-28C90 18 80 4 60 4z" fill="${TINTE}"/><path d="M24 72c0-13 13-19 36-19s36 6 36 19z" fill="${WEISS}"/><path d="M46 54q14 17 28 0l5 1.500q-19 24-38 0z" fill="${GELB}"/>
    <path d="M53 44h14v12q-7 6-14 0z" fill="#f2b98f"/><ellipse cx="60" cy="32" rx="17" ry="19" fill="${HAUT}"/><path d="M42 31C42 16 50 11 60 11s18 5 18 20c-8-2-14-6-19-12-4 6-9 10-17 12z" fill="${TINTE}"/>
    ${auge(53, 33)}${auge(68, 33)}<path d="M54 43q6-3 12 0-6 7-12 0z" fill="#e0213f"/><circle cx="40" cy="42" r="4" fill="${GELB}"/><circle cx="80" cy="42" r="4" fill="${GELB}"/><g fill="${GELB}"><circle cx="46" cy="8" r="4"/><circle cx="60" cy="4" r="5"/><circle cx="74" cy="8" r="4"/></g>`;
  return `<path d="M24 72c0-14 13-20 36-20s36 6 36 20z" fill="${WEISS}"/>${kragen}<path d="M53 44h14v12q-7 6-14 0z" fill="#f2b98f"/><path d="M41 28h38v10c0 11-7 17-19 17s-19-6-19-17z" fill="${HAUT}"/><path d="M41 28h7v13c0 3-7 2-7-2zM72 28h7v11c0 4-7 5-7 2z" fill="${TINTE}"/>
    ${auge(54, 34)}${auge(68, 34)}<path d="M55 45q6 5 12-1" stroke="${TINTE}" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M36 29C34 13 46 5 60 5s26 8 24 24z" fill="${WEISS}"/><rect x="33" y="24" width="54" height="8" rx="4" fill="${GELB}"/>
    <path d="M78 20C80 6 90 1 99 3c1 10-6 20-17 21z" fill="${GELB}"/><path d="M80 22l14-15" stroke="${TINTE}" stroke-width="1.600"/><g fill="currentColor">${zeichen(id, 60, 15, 13)}</g>`;
}
const bildSpeicher = new Map();
function kartenBild(k) {
  const key = `${k.farbe}-${k.rang}`;
  let s = bildSpeicher.get(key);
  if (s) return s;
  const wert = (x, y, g) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${g}" font-weight="900" fill="${WEISS}" letter-spacing="-1.500" style="font-family:var(--schrift)">${k.wert}</text>`;
  const tiefe = { herz: -3, karo: 0, pik: 3, kreuz: 1 }[k.farbe];
  if (k.rang === 7) s = `<g fill="currentColor">${zeichen(k.farbe, 64, 92, 104)}</g>${wert(64, 107 + tiefe, 42)}`;
  else if (k.rang < 4) s = `<g fill="currentColor">${zeichen(k.farbe, 61, 92, 72)}</g>${wert(61, 102 + tiefe, k.wert === "10" ? 27 : 30)}`;
  else {
    const halb = figur(k.rang, k.farbe);
    s = `<circle cx="66" cy="40" r="33" fill="#fff" opacity=".16"/><circle cx="34" cy="100" r="33" fill="#fff" opacity=".16"/><g transform="translate(4 0)">${halb}</g><g transform="rotate(180 50 70) translate(4 0)">${halb}</g><path d="M4 66l92 0v8H4z" fill="${GELB}"/>`;
  }
  s = `<svg viewBox="0 0 100 140" aria-hidden="true">${s}</svg>`;
  bildSpeicher.set(key, s);
  return s;
}

/** Karte als Element. verdeckt=true zeigt die Rückseite. */
export function karteElement(k, { verdeckt = false, tag = "div" } = {}) {
  if (verdeckt || !k) return h(`${tag}.karte.rueckseite`, { "aria-label": "Verdeckte Karte" });
  const f = BLAETTER[k.blatt].farben[k.farbIndex];
  const bild = h("span.bild");
  bild.innerHTML = kartenBild(k);
  const el = h(`${tag}.karte.${f.css}${istBild(k) ? ".figur" : ""}`, { "aria-label": kartenName(k) }, bild,
    h("span.ecke", {}, h("i", { text: k.wert }), farbSymbol(f)));
  if (tag !== "button") el.setAttribute("role", "img");
  return el;
}
