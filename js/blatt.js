// Gewinnchance eines Blatts (ohne DOM): gelernt aus vielen tausend selbst gespielten Partien (werkzeug/lernen.mjs).
// Merkmale: Buben-Muster, Trumpfzahl, Trumpf-Ass/-Zehn, Muster jeder Nebenfarbe, gedrückte Augen, Vorhand.
import { FARBEN } from "./engine.js";
import { neuesSpielObjekt, spielwert, nullWert, reizwerte } from "./skatregeln.js";
import { ordnung, maske } from "./loeser.js";
import { GEWICHTE } from "./gewichte.js";

export const SPIELE = [...FARBEN.map((f) => neuesSpielObjekt("farbe", { trumpf: f })), neuesSpielObjekt("grand"), neuesSpielObjekt("null")];
const ORD = SPIELE.map(ordnung);
const zahl = (m) => { let n = 0; while (m) { m &= m - 1; n++; } return n; };
export const augenMaske = (m, o) => { let s = 0; while (m) { const i = 31 - Math.clz32(m); s += o.augen[i]; m &= ~(1 << i); } return s; };
const sig = (x) => 1 / (1 + Math.exp(-x));

/** Merkmale als Liste [Index, Wert]. Farbe: 0–15 Buben, 16–27 Trumpfzahl, 28 Ass, 29 Zehn, 30–157 Farbmuster, 158 Skataugen, 159 Vorhand, 160 Grundwert.
 *  Grand: 0–15 Buben, 16–31 Buben als Vorhand, 32–159 Farbmuster, 160 Skataugen, 161 Grundwert. Null: 0–255 Farbmuster, 256 Grundwert. */
export function merkmale(spiel, m, skatAugen, vorhand) {
  if (spiel.art === "null") return [[256, 1], [m & 255, 1], [(m >>> 8) & 255, 1], [(m >>> 16) & 255, 1], [m >>> 24, 1]];
  const buben = m >>> 28;
  if (spiel.art === "grand") return [[161, 1], [(vorhand ? 16 : 0) + buben, 1], [32 + (m & 127), 1], [32 + ((m >>> 7) & 127), 1], [32 + ((m >>> 14) & 127), 1], [32 + ((m >>> 21) & 127), 1], [160, skatAugen / 10]];
  const t = m >>> 21;
  return [[160, 1], [buben, 1], [16 + zahl(t), 1], [28, (t >> 6) & 1], [29, (t >> 5) & 1], [30 + (m & 127), 1], [30 + ((m >>> 7) & 127), 1], [30 + ((m >>> 14) & 127), 1], [158, skatAugen / 10], [159, vorhand ? 1 : 0]];
}
export const MERKMALE = { farbe: 161, grand: 162, null: 257 };

/** Gewinnchance (0…1) für ein Blatt aus 10 Karten als Maske in der Ordnung des Spiels. */
export function chanceMaske(spiel, m, skatAugen = 8, vorhand = false) {
  const g = GEWICHTE[spiel.art];
  if (spiel.art === "null") return sig(g[256] + g[m & 255] + g[(m >>> 8) & 255] + g[(m >>> 16) & 255] + g[m >>> 24]);
  const buben = m >>> 28;
  if (spiel.art === "grand") return sig(g[161] + g[(vorhand ? 16 : 0) + buben] + g[32 + (m & 127)] + g[32 + ((m >>> 7) & 127)] + g[32 + ((m >>> 14) & 127)] + g[32 + ((m >>> 21) & 127)] + g[160] * skatAugen / 10);
  const t = m >>> 21;
  return sig(g[160] + g[buben] + g[16 + zahl(t)] + ((t >> 6) & 1) * g[28] + ((t >> 5) & 1) * g[29] + g[30 + (m & 127)] + g[30 + ((m >>> 7) & 127)] + g[30 + ((m >>> 14) & 127)] + g[158] * skatAugen / 10 + (vorhand ? g[159] : 0));
}
export const chance = (spiel, hand10, skatAugen = 8, vorhand = false) => chanceMaske(spiel, maske(hand10, ordnung(spiel)), skatAugen, vorhand);

/** Spitzenzahl aus der Maske (Hand + Skat). */
export function spitzenMaske(spiel, m) {
  const unten = spiel.art === "grand" ? 28 : 21;
  const mit = m >>> 31;
  let n = 0;
  for (let b = 31; b >= unten && ((m >>> b) & 1) === mit; b--) n++;
  return n;
}
const WERT = new Map();
function wertVon(si, n, hand) {
  const k = si * 64 + n * 2 + (hand ? 1 : 0);
  let w = WERT.get(k);
  if (w == null) { const s = { ...SPIELE[si], hand }; w = s.art === "null" ? nullWert(s) : spielwert(s, { spitzenAnzahl: n }).wert; WERT.set(k, w); }
  return w;
}

const alleBits = (karten) => ORD.map((o) => karten.map((k) => 1 << o.bit.get(k.id)));

/** Je Spiel die besten Drückungen aus 12 Karten: [{si, spiel, p, wert, druecken:[i,j]}] */
export function besteDrueckungen(hand12, vorhand = false) {
  const B = alleBits(hand12), out = [];
  for (let si = 0; si < 6; si++) {
    const spiel = SPIELE[si], o = ORD[si], b = B[si];
    const alle = b.reduce((a, x) => a | x, 0);
    const wert = wertVon(si, spiel.art === "null" ? 0 : spitzenMaske(spiel, alle), false);
    let best = null;
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
      const weg = b[i] | b[j];
      if (spiel.art !== "null" && (weg & o.masken[o.trumpf])) continue;
      const p = chanceMaske(spiel, alle & ~weg, spiel.art === "null" ? 0 : augenMaske(weg, o), vorhand);
      if (!best || p > best.p) best = { si, spiel, p, wert, druecken: [i, j] };
    }
    if (best) out.push(best);
  }
  return out;
}
/** Erwartete Listenpunkte: gewonnen +Wert, verloren −2 × Wert (überreizt: sicher verloren). */
export const erwartung = (p, wert, reizwert) => (wert >= reizwert ? p * wert - (1 - p) * 2 * wert : -2 * Math.max(wert, reizwert));

/**
 * Bewertung eines 10-Karten-Blatts über alle (oder zufällige) Skats.
 * @returns {limit, handLimit, chancen: [{spiel, p}] } limit = höchster Reizwert mit Erwartung ≥ schwelle.
 */
export function bewerteBlatt(hand10, { vorhand = false, schwelle = 0, alleKarten, rng = Math.random, skats = 60 } = {}) {
  const ids = new Set(hand10.map((k) => k.id));
  const rest = alleKarten.filter((k) => !ids.has(k.id));
  const werte = reizwerte().filter((w) => w <= 120);
  const ev = new Float64Array(werte.length);
  const jeSpiel = SPIELE.map((spiel) => ({ spiel, p: 0, w: 0 }));
  for (let s = 0; s < skats; s++) {
    const a = Math.floor(rng() * 22); let b = Math.floor(rng() * 21); if (b >= a) b++;
    const opt = besteDrueckungen([...hand10, rest[a], rest[b]], vorhand);
    for (const x of opt) { jeSpiel[x.si].p += x.p / skats; jeSpiel[x.si].w += x.wert / skats; }
    for (let i = 0; i < werte.length; i++) {
      let best = -2 * werte[i];
      for (const x of opt) { const e = erwartung(x.p, x.wert, werte[i]); if (e > best) best = e; }
      ev[i] += best / skats;
    }
  }
  let limit = 0;
  for (let i = 0; i < werte.length; i++) if (ev[i] >= schwelle) limit = werte[i]; else break;
  return { limit, ev18: ev[0], chancen: jeSpiel.sort((a, b) => b.p - a.p) };
}

/** Handspiel-Aussichten: je Spiel Chance und mittlerer Wert, ohne den Skat zu kennen. */
export function handAussichten(hand10, reizwert, { vorhand = false, alleKarten }) {
  const ids = new Set(hand10.map((k) => k.id));
  const rest = alleKarten.filter((k) => !ids.has(k.id));
  const Bh = alleBits(hand10), Br = alleBits(rest);
  return SPIELE.map((spiel, si) => {
    const m = Bh[si].reduce((a, x) => a | x, 0);
    const p = chanceMaske(spiel, m, spiel.art === "null" ? 0 : rest.reduce((s, k, i) => s + ORD[si].augen[31 - Math.clz32(Br[si][i])], 0) / 11, vorhand);
    let ev = 0, n = 0;
    for (let i = 0; i < 22; i++) for (let j = i + 1; j < 22; j++) {
      const w = wertVon(si, spiel.art === "null" ? 0 : spitzenMaske(spiel, m | Br[si][i] | Br[si][j]), true);
      ev += erwartung(p, w, reizwert); n++;
    }
    return { spiel, p, ev: ev / n };
  });
}
