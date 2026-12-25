// Alle Rechenaufträge an den Computerspieler – läuft im Web Worker, notfalls direkt.
import { reizLimit, kiDrueckenUndAnsagen, kiKontra, kiRe } from "./skatki.js";
import { neuesSkatSpiel, nimmSkat } from "./skatregeln.js";
import { meisterLimit, meisterHandSpiel, meisterDruecken, meisterKarte, meisterKontra, meisterRe, bewerteZuege } from "./meister.js";
import { besteDrueckungen, chance } from "./blatt.js";
import { bestesErgebnis } from "./raetsel.js";

const MUT = [0, 4, -1]; // Lena reizt mutiger, Max vorsichtiger (Punkte Erwartung, die sie zu riskieren bereit sind)
const auftraege = {
  /** Reizgrenze eines Computerspielers. */
  limit({ sp, i, stufe }) {
    if (stufe <= 1) return reizLimit(sp.haende[i], 1);
    const { limit } = meisterLimit(sp.haende[i], { vorhand: i === sp.vorhand, mut: MUT[i] + (stufe === 2 ? Math.random() * 14 - 6 : 0) });
    return limit;
  },
  /** Ansage: { hand: Spiel } oder { druecken, spiel }. sp = Stand vor der Skataufnahme. */
  ansage({ sp, i, wert, stufe }) {
    const vorhand = i === sp.vorhand;
    if (stufe <= 1) { const x = structuredClone(sp); nimmSkat(x, i); return kiDrueckenUndAnsagen(x.haende[i], wert, 1); }
    const hand = stufe >= 3 ? meisterHandSpiel(sp.haende[i], wert, { vorhand }) : null;
    if (hand) return { hand };
    const x = structuredClone(sp); nimmSkat(x, i);
    const d = meisterDruecken(x.haende[i], wert, { vorhand });
    return { druecken: d.druecken, spiel: d.spiel };
  },
  karte({ sp, i, stufe, zeitMs }) { return meisterKarte(sp, i, stufe, { zeitMs }); },
  zuege({ sp, i, zeitMs = 450, proben = 60 }) { return bewerteZuege(sp, i, { zeitMs, proben }); },
  kontra({ sp, i, stufe }) { return stufe >= 3 ? meisterKontra(sp, i) : kiKontra(sp, i, stufe); },
  re({ sp, i, stufe }) { return stufe >= 3 ? meisterRe(sp, i) : kiRe(sp, i, stufe); },
  /** Für die Lernhilfe: Reizgrenze und Gewinnchancen des eigenen Blatts. */
  blatt({ sp, i }) { return meisterLimit(sp.haende[i], { vorhand: i === sp.vorhand, skats: 100 }); },
  /** Gewinnchancen je Spiel mit gedrücktem Skat bzw. beste Drückung aus 12 Karten. */
  druecken({ hand12, wert, vorhand }) { return meisterDruecken(hand12, wert, { vorhand }); },
  chancen({ hand, skat, vorhand, spiele, skatAugen }) { return spiele.map((s) => chance(s, hand, s.art === "null" ? 0 : skatAugen, vorhand)); },
  perfekt({ sp }) { return bestesErgebnis(sp); },
};
export const aufgabe = (art, daten) => auftraege[art](daten);
