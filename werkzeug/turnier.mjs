// Misst Spielstärke: node werkzeug/turnier.mjs <Prüfling> <Gegner> [Sekunden]
// Spieler: alt1 alt2 alt3 (frühere Computer) · neu1 neu2 neu3 neu4 · kar3 = neues Kartenspiel mit altem Reizen, rei3 = umgekehrt. Jedes Blatt wird 3× gespielt, der Prüfling sitzt reihum auf
// jedem Platz; dazu 3× mit lauter Gegnern. Ergebnis = Vorsprung in Punkten je Spiel bei genau gleichen Karten.
import { Worker, isMainThread, workerData, parentPort } from "node:worker_threads";
import { zufallMitSaat, mischen } from "../js/engine.js";
import * as R from "../js/skatregeln.js";
import * as K from "../js/skatki.js";
import * as M from "../js/meister.js";
if (isMainThread) {
  const [, , pruefling, gegner, sek = "50", kerne = "4"] = process.argv; const e = []; let aus = 0;
  for (let w = 0; w < +kerne; w++) new Worker(new URL(import.meta.url), { workerData: { pruefling, gegner, sek: +sek, saat: 500 + w } }).on("message", (m) => e.push(m)).on("exit", () => {
    if (++aus < +kerne) return;
    const mi = (f) => e.reduce((a, x) => a + f(x), 0) / e.length, v = mi((x) => x.vorteil), sd = Math.sqrt(mi((x) => (x.vorteil - v) ** 2) / e.length);
    const s = (k) => e.reduce((a, x) => a + x[k], 0);
    console.log(`${pruefling} gegen ${gegner}: ${v >= 0 ? "+" : ""}${v.toFixed(1)} Punkte/Spiel Vorsprung (±${(1.96 * sd).toFixed(1)}), ${e.length} Blätter · Alleinspiele ${(100 * s("allein") / (3 * e.length)).toFixed(0)} %, davon gewonnen ${(100 * s("gew") / s("allein")).toFixed(0)} % · Gegner-Alleinspiele ${s("gAllein")}, gewonnen ${(100 * s("gGew") / s("gAllein")).toFixed(0)} % (sonst ${(100 * s("bGew") / s("bAllein")).toFixed(0)} %)`);
  });
} else {
  const { sek, saat } = workerData, T = performance.now(), grund = zufallMitSaat(saat);
  const deck = M.ALLE_KARTEN;
  const spiele = (karten, geber, typ, sd) => {
    const rng = zufallMitSaat(sd), sp = R.neuesSkatSpiel({ geber, karten }), lim = [];
    const neu = (i) => /neu|rei/.test(typ[i]), spielt = (i) => /neu|kar/.test(typ[i]), st = (i) => +typ[i].slice(3);
    let f;
    while ((f = R.reizFrage(sp.reizung))) {
      const i = f.spieler; let ja;
      if (neu(i) && st(i) > 1) { lim[i] ??= M.meisterLimit(sp.haende[i], { vorhand: i === sp.vorhand, rng }).limit; ja = f.wert != null && f.wert <= lim[i]; }
      else ja = K.kiReizAntwort(sp, i, neu(i) ? 2 : Math.min(3, st(i)), rng);
      M.merkeGebot(sp, f, ja); R.reizAntwort(sp.reizung, ja);
    }
    const r = R.reizErgebnis(sp.reizung); if (r.alleGepasst) return { p: [0, 0, 0], a: null };
    const a = r.alleinspieler, vh = a === sp.vorhand, n = neu(a) && st(a) > 1;
    const hs = n ? M.meisterHandSpiel(sp.haende[a], r.wert, { vorhand: vh, rng }) : K.kiHandSpiel(sp.haende[a], r.wert, Math.min(3, st(a)));
    if (hs) R.sageAn(sp, a, r.wert, hs);
    else { R.nimmSkat(sp, a); const d = n ? M.meisterDruecken(sp.haende[a], r.wert, { vorhand: vh }) : K.kiDrueckenUndAnsagen(sp.haende[a], r.wert, st(a), rng); R.druecke(sp, a, d.druecken); R.sageAn(sp, a, r.wert, d.spiel); }
    while (!sp.fertig) { const i = sp.amZug; const k = spielt(i) ? M.meisterKarte(sp, i, st(i), { rng, zeitMs: 150 }) : K.kiKarte(sp, i, st(i), { rng, maxMs: 60, maxSamples: 25 }); const x = R.spieleKarte(sp, i, k); if (!x.ok) throw new Error(x.grund); }
    const e = R.spielErgebnis(sp); return { p: e.punkte, a, g: e.gewonnen };
  };
  let n = 0;
  while (performance.now() - T < sek * 1000) {
    const karten = mischen(deck, grund), sd = saat * 1e5 + n++, geber = n % 3, G = workerData.gegner;
    const basis = spiele(karten, geber, [G, G, G], sd); let vorteil = 0, allein = 0, gew = 0, gAllein = 0, gGew = 0;
    for (let platz = 0; platz < 3; platz++) {
      const typ = [G, G, G]; typ[platz] = workerData.pruefling; const x = spiele(karten, geber, typ, sd);
      const rel = (p) => p[platz] - (p[0] + p[1] + p[2] - p[platz]) / 2; // eigener Stand gegen den Schnitt der beiden anderen
      vorteil += (rel(x.p) - rel(basis.p)) / 3;
      if (x.a === platz) { allein++; if (x.g) gew++; } else if (x.a != null) { gAllein++; if (x.g) gGew++; }
    }
    parentPort.postMessage({ vorteil, allein, gew, gAllein, gGew, bAllein: basis.a == null ? 0 : 1, bGew: basis.g ? 1 : 0 });
  }
}
