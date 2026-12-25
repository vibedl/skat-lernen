// Prüft den Löser gegen stumpfes Durchprobieren (kleine Restblätter) und misst das Tempo bei vollen Händen.
import { ordnung, maske, ladeStellung, wertNachZug, nullNachZug, bits, knotenZahl } from "../js/loeser.js";
import { neuesDeck } from "../js/deck.js";
import { mischen, zufallMitSaat } from "../js/engine.js";
import { neuesSpielObjekt, legaleKarten, stichSieger, augenSumme } from "../js/skatregeln.js";
const spiele = [["farbe", "kreuz"], ["farbe", "herz"], ["farbe", "karo"], ["grand"], ["null"]].map(([a, t]) => neuesSpielObjekt(a, { trumpf: t }));
const rng = zufallMitSaat(7);
const deck = neuesDeck().sort((a, b) => (a.id < b.id ? -1 : 1));
function stumpf(haende, spiel, dran, stich, sp, a) { // künftige Augen bzw. 1/0 im Null
  if (!haende.some((h) => h.length) && !stich.length) return spiel.art === "null" ? 1 : 0;
  const max = dran === a; let best = max ? -1 : 999;
  for (const k of legaleKarten(haende[dran], stich, spiel)) {
    const h2 = haende.map((h, i) => (i === dran ? h.filter((x) => x !== k) : h));
    const s2 = [...stich, k], sp2 = [...sp, dran];
    let v;
    if (s2.length < 3) v = stumpf(h2, spiel, (dran + 1) % 3, s2, sp2, a);
    else { const w = sp2[stichSieger(s2, spiel)];
      if (spiel.art === "null") v = w === a ? 0 : stumpf(h2, spiel, w, [], [], a);
      else v = (w === a ? augenSumme(s2) : 0) + stumpf(h2, spiel, w, [], [], a); }
    best = max ? Math.max(best, v) : Math.min(best, v);
  }
  return best;
}
let n = 0, fehler = 0;
for (let i = 0; i < 1500; i++) {
  const spiel = spiele[i % 5], o = ordnung(spiel), k = 2 + (i % 3 ? 1 : 2), d = mischen(deck, rng);
  const h = [d.slice(0, k), d.slice(k, 2 * k), d.slice(2 * k, 3 * k)], a = i % 3, dran = (i >> 2) % 3;
  const m = h.map((x) => maske(x, o)); ladeStellung(o, m, a);
  const rest = m[0] | m[1] | m[2];
  // auch mitten im Stich prüfen
  let stich = [], sp = [], hh = h.map((x) => [...x]), p = dran;
  for (let z = 0; z < i % 3; z++) { const l = legaleKarten(hh[p], stich, spiel); const c = l[Math.floor(rng() * l.length)]; hh[p] = hh[p].filter((x) => x !== c); stich.push(c); sp.push(p); p = (p + 1) % 3; }
  for (const c of legaleKarten(hh[p], stich, spiel)) {
    const sb = stich.map((x) => o.bit.get(x.id));
    const v = o.istNull ? nullNachZug(rest, dran, sb, o.bit.get(c.id)) : wertNachZug(rest, dran, sb, o.bit.get(c.id), -1, 121);
    const h2 = hh.map((x, j) => (j === p ? x.filter((y) => y !== c) : x)), s2 = [...stich, c], sp2 = [...sp, p];
    let w;
    if (s2.length < 3) w = stumpf(h2, spiel, (p + 1) % 3, s2, sp2, a);
    else { const g = sp2[stichSieger(s2, spiel)]; w = o.istNull ? (g === a ? 0 : stumpf(h2, spiel, g, [], [], a)) : (g === a ? augenSumme(s2) : 0) + stumpf(h2, spiel, g, [], [], a); }
    n++; if (v !== w) { fehler++; if (fehler < 4) console.log("ABWEICHUNG", spiel, v, w); }
  }
}
console.log(`Richtigkeit: ${n} Züge verglichen, ${fehler} Abweichungen`);
for (const spiel of [spiele[0], spiele[3], spiele[4]]) for (const k of [10, 9, 8, 7, 6]) for (const art of ["genau", "61"]) {
  const zeiten = [];
  for (let i = 0; i < 25; i++) {
    const d = mischen(deck, rng), h = [d.slice(0, k), d.slice(10, 10 + k), d.slice(20, 20 + k)], o = ordnung(spiel), m = h.map((x) => maske(x, o));
    ladeStellung(o, m, 0); const rest = m[0] | m[1] | m[2]; const t = performance.now();
    for (const c of bits(m[i % 3])) o.istNull ? nullNachZug(rest, i % 3, [], c) : art === "genau" ? wertNachZug(rest, i % 3, [], c, -1, 121) : wertNachZug(rest, i % 3, [], c, k * 6 - 1, k * 6);
    zeiten.push(performance.now() - t);
  }
  zeiten.sort((a, b) => a - b); console.log(spiel.art, `${k} Karten`, art, `alle Züge: Median ${zeiten[12].toFixed(1)} ms, Max ${zeiten[24].toFixed(1)} ms`);
}
