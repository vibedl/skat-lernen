// Erzeugt Lernpartien: node werkzeug/daten.mjs <Anzahl> <Ausgabe.jsonl> [Saat]   (mehrere Kerne)
import { Worker, isMainThread, workerData, parentPort } from "node:worker_threads";
import { appendFileSync, writeFileSync } from "node:fs";
import { zufallMitSaat, mischen } from "../js/engine.js";
import { neuesSkatSpiel, nimmSkat, druecke, sageAn, spieleKarte, spielErgebnis, augenSumme } from "../js/skatregeln.js";
import { besteDrueckungen, merkmale } from "../js/blatt.js";
import { bewerteZuege } from "../js/meister.js";
import { maske, ordnung } from "../js/loeser.js";
import { GEWICHTE } from "../js/gewichte.js";
import { farbStaerke, grandStaerke, nullRisiko } from "../js/skatki.js";
if (isMainThread) {
  const [, , N, aus, saat = "1"] = process.argv; writeFileSync(aus, ""); const W = 5; let fertig = 0;
  for (let w = 0; w < W; w++) new Worker(new URL(import.meta.url), { workerData: { n: Math.ceil(N / W), saat: +saat * 1000 + w } }).on("message", (m) => { appendFileSync(aus, m.join("\n") + "\n"); }).on("exit", () => { if (++fertig === W) console.log("fertig"); });
} else {
  const rng = zufallMitSaat(workerData.saat); let puffer = [];
  const roh = (spiel, hand) => (spiel.art === "farbe" ? (farbStaerke(hand, spiel.trumpf) - 7) * 0.9 : spiel.art === "grand" ? (grandStaerke(hand) - 7.5) * 0.8 : (1 - nullRisiko(hand)) * 1.2);
  const gelernt = (art) => GEWICHTE[art].some((x) => x);
  for (let z = 0; z < workerData.n;) {
    const sp = neuesSkatSpiel({ geber: Math.floor(rng() * 3), rng }); const a = Math.floor(rng() * 3);
    nimmSkat(sp, a); const h12 = sp.haende[a];
    // Spielart gezielt ziehen, damit Grand und Null genug vorkommen; klare Fälle seltener nehmen
    const x = rng(), art = x < 0.5 ? "farbe" : x < 0.8 ? "grand" : "null";
    let opt = besteDrueckungen(h12, a === sp.vorhand).filter((y) => y.spiel.art === art);
    let wahl;
    if (gelernt(art)) {
      opt = opt.map((y) => ({ ...y, v: Math.log(y.p / (1 - y.p + 1e-9)) + rng() * 2 })).sort((y, z) => z.v - y.v)[0];
      if (opt.p < 0.2 && rng() < 0.93) continue; if (opt.p > 0.95 && rng() < 0.6) continue;
      wahl = { spiel: opt.spiel, weg: opt.druecken.map((i) => h12[i]) };
      if (rng() < 0.15) { const m = mischen(h12.filter((k) => art === "null" || (k.rang !== 4 && k.farbe !== wahl.spiel.trumpf)), rng); if (m.length >= 2) wahl.weg = m.slice(0, 2); }
    } else {
      const alle = [];
      for (let t = 0; t < 40; t++) { const m = mischen(h12, rng), weg = m.slice(0, 2), rest = m.slice(2);
        for (const { spiel } of opt) { if (art !== "null" && weg.some((k) => k.rang === 4 || k.farbe === spiel.trumpf)) continue; alle.push({ spiel, weg, v: roh(spiel, rest) + (art === "null" ? 0 : augenSumme(weg) / 30) + rng() }); } }
      wahl = alle.sort((y, z) => z.v - y.v)[0]; if (!wahl || (wahl.v < -2 && rng() < 0.93)) continue;
    }
    druecke(sp, a, wahl.weg); sageAn(sp, a, 18, wahl.spiel);
    const m = merkmale(sp.spiel, maske(sp.haende[a], ordnung(sp.spiel)), augenSumme(sp.skat), a === sp.vorhand);
    while (!sp.fertig) spieleKarte(sp, sp.amZug, bewerteZuege(sp, sp.amZug, { zeitMs: 40, proben: 10, rng, ableiten: gelernt(sp.spiel.art) }).karte);
    const g = spielErgebnis(sp).gewonnen ? 1 : 0;
    puffer.push(JSON.stringify([sp.spiel.art, m.filter((x) => x[1]), g])); z++;
    if (puffer.length >= 25) { parentPort.postMessage(puffer); puffer = []; }
  }
  if (puffer.length) parentPort.postMessage(puffer);
}
