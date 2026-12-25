// Kartendeck: 32 Karten (Skatblatt), französisch oder deutsch
import { h, shuffle } from "./ui.js";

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

export const farbForm = (id) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${FORM[id]}</svg>`;

/** Karte als Element: Wert und Zeichen in der Ecke, ein Zeichen in der Fläche. verdeckt=true zeigt die Rückseite. */
export function karteElement(k, { verdeckt = false, tag = "div" } = {}) {
  if (verdeckt || !k) return h(`${tag}.karte.rueckseite`, { "aria-label": "Verdeckte Karte" });
  const f = BLAETTER[k.blatt].farben[k.farbIndex];
  const el = h(`${tag}.karte.${k.farbe}`, { "aria-label": kartenName(k) }, h("span.ecke", {}, h("i", { text: k.wert }), farbSymbol(f)), h("span.bild", {}, farbSymbol(f)));
  if (tag !== "button") el.setAttribute("role", "img");
  return el;
}
