import { neuesRaetsel, fortsetzung, offeneWerte } from "../js/raetsel.js";
import { zufallMitSaat } from "../js/engine.js";
const rng = zufallMitSaat(3);
for (const st of [1, 2, 3]) { const z = []; let ok = 0, gegen = 0;
  for (let i = 0; i < 40; i++) { const t = performance.now(), r = neuesRaetsel(rng, st); z.push(performance.now() - t);
    // Gegenprobe: beste Fortsetzung muss genau das Ziel ergeben
    const l = fortsetzung(r.haende, r.spiel, r.allein, 0, r.werte[0].karte); let a = 0; for (const x of l) if (x.augen != null && x.sieger === r.allein) a += x.augen;
    if ((r.allein === 0 ? a : r.summe - a) === r.ziel) ok++; if (r.allein) gegen++; }
  console.log(`Stufe ${st}: ${ok}/40 Linien stimmen mit dem Ziel überein, ${gegen} als Gegenspieler, längste Suche ${Math.max(...z).toFixed(0)} ms`); }
