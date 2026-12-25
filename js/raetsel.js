// Endspiel-Rätsel und Rückblick mit offenen Karten (ohne DOM) – alles mit dem exakten Löser.
import { mischen } from "./engine.js";
import { neuesSpielObjekt, stichSieger, augenSumme, legaleKarten } from "./skatregeln.js";
import { ordnung, maske, ladeStellung, setzeGrenze, ZU_LANG, wertNachZug, nullNachZug } from "./loeser.js";
import { ALLE_KARTEN } from "./meister.js";

/** Künftige Augen des Alleinspielers je erlaubter Karte bei offenen Karten. */
export function offeneWerte(haende, spiel, allein, dran, stich = [], spieler = []) {
  const o = ordnung(spiel), h = haende.map((x) => maske(x, o)), sb = stich.map((k) => o.bit.get(k.id));
  spieler.forEach((q, j) => (h[q] |= 1 << sb[j]));
  ladeStellung(o, h, allein); setzeGrenze(4e6);
  const rest = h[0] | h[1] | h[2], vorn = spieler.length ? spieler[0] : dran;
  return legaleKarten(haende[dran], stich, spiel).map((karte) => ({ karte, wert: o.istNull ? nullNachZug(rest, vorn, sb, o.bit.get(karte.id)) : wertNachZug(rest, vorn, sb, o.bit.get(karte.id), -1, 121) }));
}
/** Beste Fortsetzung nach `erste` als Liste {spieler, karte}, bis der Stich (oder alles) zu Ende ist. */
export function fortsetzung(haende, spiel, allein, dran, erste, stiche = 9) {
  let h = haende.map((x) => [...x]), stich = [], spieler = [], p = dran, k = erste, n = 0;
  const out = [];
  while (h[p].length) {
    if (!k) { const w = offeneWerte(h, spiel, allein, p, stich, spieler); w.sort((a, b) => (p === allein ? b.wert - a.wert : a.wert - b.wert)); k = w[0].karte; }
    out.push({ spieler: p, karte: k });
    h[p] = h[p].filter((x) => x.id !== k.id); stich.push(k); spieler.push(p); k = null;
    if (stich.length === 3) { const s = stichSieger(stich, spiel); out.at(-1).sieger = spieler[s]; out.at(-1).augen = augenSumme(stich); p = spieler[s]; stich = []; spieler = []; if (++n >= stiche) break; } else p = (p + 1) % 3;
  }
  return out;
}
/** Rätsel: offene Restkarten, genau eine Karte reicht. { haende, spiel, allein, ziel, werte, richtig } */
export function neuesRaetsel(rng = Math.random, stufe = 1) {
  const n = stufe >= 3 ? 5 : stufe === 2 ? 4 : 3;
  for (let v = 0; v < 6000; v++) {
    const r = rng(), spiel = neuesSpielObjekt(r < 0.7 ? "farbe" : "grand", { trumpf: ["kreuz", "pik", "herz", "karo"][Math.floor(rng() * 4)] });
    const d = mischen(ALLE_KARTEN, rng), haende = [d.slice(0, n), d.slice(n, 2 * n), d.slice(2 * n, 3 * n)];
    const allein = rng() < 0.65 ? 0 : 1 + Math.floor(rng() * 2);
    const summe = augenSumme(haende.flat());
    const werte = offeneWerte(haende, spiel, allein, 0).map((x) => ({ karte: x.karte, augen: allein === 0 ? x.wert : summe - x.wert })).sort((a, b) => b.augen - a.augen);
    const abstand = werte[0].augen - werte[1].augen;
    if (abstand < 8 || werte[0].augen < 14) continue;
    // Zu leicht: die Lösung ist nur die höchste Trumpfkarte und alles andere verliert haushoch
    if (stufe >= 2 && werte[1].augen === 0) continue;
    return { haende, spiel, allein, werte, ziel: werte[0].augen, summe, richtig: werte[0].karte.id };
  }
  return null;
}
/** Was wäre bei offenen Karten und bestem Spiel aller herausgekommen? Augen des Alleinspielers bzw. 1/0 im Null, null = zu aufwendig. */
export function bestesErgebnis(sp) {
  if (sp.spiel.art === "ramsch") return null;
  const a = sp.alleinspieler, haende = sp.haende.map((h) => [...h]);
  for (const s of sp.stiche) s.karten.forEach((k, j) => haende[s.spieler[j]].push(k));
  try {
    const w = offeneWerte(haende, sp.spiel, a, sp.vorhand).map((x) => x.wert);
    const best = sp.vorhand === a ? Math.max(...w) : Math.min(...w);
    return sp.spiel.art === "null" ? best : best + augenSumme(sp.skat);
  } catch (e) { if (e === ZU_LANG) return null; throw e; }
}
