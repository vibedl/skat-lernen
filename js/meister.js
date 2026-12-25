// Starker Computerspieler (ohne DOM, läuft im Web Worker). Sieht nur, was ein Mensch am Tisch auch sieht:
// eigene Hand, gespielte Karten, Reizung, Ansage. Zieht daraus viele mögliche Kartenverteilungen, gewichtet sie nach
// Plausibilität (Fehlfarben, Gebote, passendes Blatt zur Ansage) und löst jede exakt (loeser.js).
import { mischen } from "./engine.js";
import { neuesDeck } from "./deck.js";
import { neuesSpielObjekt, legaleKarten, spielwert } from "./skatregeln.js";
import { heuristikKarte, monteCarloKarte, fehlfarben } from "./skatki.js";
import { ordnung, maske, ladeStellung, setzeGrenze, ZU_LANG, wertNachZug, nullNachZug } from "./loeser.js";
import { SPIELE, chanceMaske, chance, augenMaske, spitzenMaske, besteDrueckungen, bewerteBlatt, handAussichten, erwartung } from "./blatt.js";

export const ALLE_KARTEN = neuesDeck("franzoesisch").sort((a, b) => (a.id < b.id ? -1 : 1));
const jetzt = () => performance.now();
const sig = (x) => 1 / (1 + Math.exp(-x));

/* ================================================================ Reizen und Ansagen */

/** Reizantwort merken: höchstes gehaltenes/gesagtes Gebot je Spieler (0 = gleich gepasst, null = nicht gefragt). Für alle hörbar. */
export function merkeGebot(sp, frage, ja) {
  sp.gebote ??= [null, null, null];
  const i = frage.spieler;
  if (ja) sp.gebote[i] = frage.wert; else sp.gebote[i] ??= 0;
}
export const meisterLimit = (hand, { vorhand = false, mut = 0, rng = Math.random, skats = 60 } = {}) => bewerteBlatt(hand, { vorhand, schwelle: -mut, alleKarten: ALLE_KARTEN, rng, skats });

/** Hand spielen? Gibt das Spiel zurück oder null (Skat aufnehmen). */
export function meisterHandSpiel(hand, reizwert, { vorhand = false, rng = Math.random } = {}) {
  const best = handAussichten(hand, reizwert, { vorhand, alleKarten: ALLE_KARTEN }).sort((a, b) => b.ev - a.ev)[0];
  if (best.p < 0.8) return null;
  // Vergleich: was brächte das Spiel mit Skataufnahme im Schnitt?
  const ids = new Set(hand.map((k) => k.id)), rest = ALLE_KARTEN.filter((k) => !ids.has(k.id));
  let mit = 0; const n = 40;
  for (let s = 0; s < n; s++) {
    const [a, b] = mischen(rest, rng);
    mit += Math.max(...besteDrueckungen([...hand, a, b], vorhand).map((x) => erwartung(x.p, x.wert, reizwert))) / n;
  }
  return best.ev > mit ? neuesSpielObjekt(best.spiel.art, { ...best.spiel, hand: true }) : null;
}
/** Drücken und Spiel wählen: höchste erwartete Punktzahl. */
export function meisterDruecken(hand12, reizwert, { vorhand = false } = {}) {
  // Ab 24 zählt Null nur noch offen (46). Offen sehen die Gegner alle Karten, deshalb vorsichtiger geschätzt (p²).
  const nurOffen = reizwert > 23;
  const opt = besteDrueckungen(hand12, vorhand).map((x) => (x.spiel.art === "null" && nurOffen ? { ...x, wert: 46, p: x.p * x.p } : x)).map((x) => ({ ...x, ev: erwartung(x.p, x.wert, reizwert) + x.p * 0.01 })).sort((a, b) => b.ev - a.ev);
  const b = opt[0];
  let spiel = b.spiel;
  if (spiel.art === "null" && (nurOffen || b.p > 0.985)) spiel = neuesSpielObjekt("null", { ouvert: true });
  return { druecken: b.druecken.map((i) => hand12[i]), spiel, p: b.p, reicht: b.wert >= reizwert, optionen: opt };
}

/* ================================================================ Mögliche Verteilungen */
const zahl = (m) => { let n = 0; while (m) { m &= m - 1; n++; } return n; };

/** Alles, was Spieler i über die Lage weiß, als Masken. */
function lage(sp, i) {
  const o = ordnung(sp.spiel), a = sp.alleinspieler;
  const gespielt = [0, 0, 0];
  let weg = 0;
  for (const s of [...sp.stiche, sp.stich]) s.karten.forEach((k, j) => { const b = 1 << o.bit.get(k.id); gespielt[s.spieler[j]] |= b; weg |= b; });
  const eigen = maske(sp.haende[i], o);
  const skatBekannt = i === a && sp.skatAufgenommen;
  const offen = sp.spiel.ouvert && i !== a;
  const plaetze = [0, 1, 2].filter((j) => j !== i && !(offen && j === a)).map((j) => ({ j, n: sp.haende[j].length }));
  if (!skatBekannt) plaetze.push({ j: 3, n: 2 });
  const fest = [0, 0, 0, 0];
  fest[i] = eigen;
  if (skatBekannt) fest[3] = maske(sp.skat, o);
  if (offen) fest[a] = maske(sp.haende[a], o);
  const pool = [];
  const bekannt = weg | eigen | fest[3] | (offen ? fest[a] : 0);
  for (let b = 0; b < 32; b++) if (!((bekannt >>> b) & 1)) pool.push(b);
  const fehl = fehlfarben(sp).map((set) => { let m = 0; for (const f of set) m |= o.masken[o.gruppen.indexOf(f)]; return m; });
  fehl.push(0);
  return { o, a, i, gespielt, fest, pool, plaetze, fehl, skatBekannt };
}
/** Eine zufällige, zu den Fehlfarben passende Verteilung [hand0, hand1, hand2, skat]. */
function ziehe(l, rng) {
  for (let versuch = 0; versuch < 30; versuch++) {
    const welt = [...l.fest], frei = l.plaetze.map((p) => p.n);
    const karten = mischen(l.pool, rng);
    // eingeschränkte Karten zuerst verteilen
    const moeglich = (b) => { let n = 0; for (const p of l.plaetze) if (!((l.fehl[p.j] >>> b) & 1)) n++; return n; };
    karten.sort((x, y) => moeglich(x) - moeglich(y));
    let ok = true;
    for (const b of karten) {
      let s = 0;
      l.plaetze.forEach((p, x) => { if (!((l.fehl[p.j] >>> b) & 1)) s += frei[x]; });
      if (!s) { ok = false; break; }
      let r = rng() * s;
      for (let x = 0; x < l.plaetze.length; x++) {
        if ((l.fehl[l.plaetze[x].j] >>> b) & 1) continue;
        r -= frei[x];
        if (r < 0) { frei[x]--; welt[l.plaetze[x].j] |= 1 << b; break; }
      }
    }
    if (ok && frei.every((n) => n === 0)) return welt;
  }
  return null;
}
const ORD = SPIELE.map(ordnung);
const umrechnung = new Map(); // Bit in Ordnung o → Bit je Spiel
function maskeFuer(m, o, si) {
  const key = o.key + si;
  let t = umrechnung.get(key);
  if (!t) { t = o.ids.map((id) => ORD[si].bit.get(id)); umrechnung.set(key, t); }
  let r = 0;
  while (m) { const b = 31 - Math.clz32(m); r |= 1 << t[b]; m &= ~(1 << b); }
  return r;
}
/** Grobe Güte eines Blatts vor dem Skat (beste Chance aller Spiele). */
function guete(m, o) { let g = 0; for (let si = 0; si < 6; si++) { const p = chanceMaske(SPIELE[si], maskeFuer(m, o, si), 8, false); if (p > g) g = p; } return g; }

/** Wie gut passt eine Verteilung zu Reizung und Ansage? */
function plausibel(sp, l, welt) {
  const { o, a, i } = l;
  let w = 1;
  if (i !== a) {
    const hand10 = welt[a] | l.gespielt[a], skat = welt[3];
    const p = chanceMaske(sp.spiel, hand10, o.istNull ? 0 : augenMaske(skat, o), a === sp.vorhand);
    w *= 0.03 + sig((p - 0.55) * 9);
    if (!o.istNull) {
      if (sp.skatAufgenommen) {
        const tr = zahl(skat & o.masken[o.trumpf]);
        if (tr) w *= tr === 2 ? 0.002 : 0.03;
        let s = skat;
        while (s) { const b = 31 - Math.clz32(s); s &= ~(1 << b); if (o.augen[b] === 11) w *= 0.25; else if (o.augen[b] === 10) w *= 1.6; else if (o.augen[b] === 0) w *= 0.7; }
      }
      const wert = spielwert(sp.spiel, { spitzenAnzahl: spitzenMaske(sp.spiel, hand10 | skat) }).wert;
      if (wert < sp.reizwert) w *= 0.03;
    }
  }
  if (sp.gebote) for (let q = 0; q < 3; q++) {
    if (q === i || q === a || sp.gebote[q] == null) continue;
    const g = guete(welt[q] | l.gespielt[q], o);
    w *= sp.gebote[q] >= 18 ? 0.1 + sig((g - 0.4) * 10) : 0.1 + sig((0.6 - g) * 8);
  }
  return w;
}

/* ================================================================ Kartenwahl */

/**
 * Bewertet jede erlaubte Karte von Spieler i.
 * @returns {karte, zuege: [{karte, sieg (0…1 aus Sicht von i), augen}], proben}
 */
export function bewerteZuege(sp, i, { zeitMs = 500, proben = 60, rng = Math.random, ableiten = true, grenze = 60000 } = {}) {
  const legal = legaleKarten(sp.haende[i], sp.stich.karten, sp.spiel);
  if (sp.spiel.art === "ramsch") return { karte: legal.length > 1 ? monteCarloKarte(sp, i, { rng, maxMs: zeitMs, maxSamples: 80 }) : legal[0], zuege: null, proben: 0 };
  const start = jetzt(), l = lage(sp, i), { o, a } = l;
  const stichBits = sp.stich.karten.map((k) => o.bit.get(k.id));
  const vorn = sp.stich.karten.length ? sp.stich.spieler[0] : i;
  const allein = i === a;
  const n = legal.length;
  const sieg = new Float64Array(n), punkte = new Float64Array(n);
  const lb = legal.map((k) => o.bit.get(k.id));
  // Welten ziehen: mehr als nötig, dann nach Plausibilität auswählen
  const welten = [], gew = [];
  let summe = 0;
  const kandidaten = ableiten ? proben * 5 : proben;
  for (let s = 0; s < kandidaten; s++) {
    const w = ziehe(l, rng);
    if (!w) break;
    const g = ableiten ? plausibel(sp, l, w) : 1;
    welten.push(w); gew.push(g); summe += g;
    if (s > 20 && jetzt() - start > zeitMs * 0.35) break;
  }
  if (!welten.length) return { karte: heuristikKarte(sp, i, { staerke: 2, rng }), zuege: null, proben: 0 };
  // systematische Auswahl
  const auswahl = new Map();
  const ziel = Math.min(proben, welten.length), schritt = summe / ziel;
  let u = rng() * schritt, c = 0;
  gew.forEach((g, x) => { c += g; while (u < c) { auswahl.set(x, (auswahl.get(x) ?? 0) + 1); u += schritt; } });
  // Augen bisher, inkl. Skat (je Welt verschieden)
  const habA = sp.augen[a], habG = sp.augen.reduce((s, x, j) => s + (j === a ? 0 : x), 0);
  let gezaehlt = 0;
  const werte = new Int32Array(n);
  for (const x of mischen([...auswahl.keys()], rng)) {
    const w = welten[x], viel = auswahl.get(x);
    const h = [w[0], w[1], w[2]];
    sp.stich.spieler.forEach((q, j) => (h[q] |= 1 << stichBits[j]));
    const rest = h[0] | h[1] | h[2];
    ladeStellung(o, h, a);
    if (o.istNull) {
      for (let z = 0; z < n; z++) { const v = nullNachZug(rest, vorn, stichBits, lb[z]); sieg[z] += viel * (allein ? v : 1 - v); }
    } else {
      const basis = habA + augenMaske(w[3], o);
      // Ziel: 61 – ist das Spiel schon entschieden (oder Schneider angesagt), geht es um den Schneider.
      let ziel = 61;
      if (sp.spiel.schneiderAngesagt || sp.spiel.schwarzAngesagt || basis >= 61) ziel = 90; else if (habG >= 60) ziel = 31;
      // In den ersten Stichen nur „geschafft oder nicht“ (schmales Fenster), später auch wie deutlich.
      const breit = sp.stiche.length >= 3 ? 12 : 0;
      const al = ziel - basis - 1 - breit, be = ziel - basis + breit;
      setzeGrenze(grenze);
      try {
        for (let z = 0; z < n; z++) werte[z] = basis + wertNachZug(rest, vorn, stichBits, lb[z], al, be);
      } catch (e) { if (e !== ZU_LANG) throw e; if (jetzt() - start > zeitMs && gezaehlt) break; continue; }
      for (let z = 0; z < n; z++) {
        const v = werte[z], g = v >= ziel ? 1 : 0;
        sieg[z] += viel * (allein ? g : 1 - g);
        const kl = breit ? Math.max(-12, Math.min(12, v - ziel)) : 0;
        punkte[z] += viel * (allein ? kl : -kl);
      }
    }
    gezaehlt += viel;
    if (jetzt() - start > zeitMs && gezaehlt >= 4) break;
  }
  if (!gezaehlt) return { karte: heuristikKarte(sp, i, { staerke: 2, rng }), zuege: null, proben: 0 };
  const lieb = n > 1 ? heuristikKarte(sp, i, { staerke: 2, rng, gedaechtnis: true }) : legal[0];
  const zuege = legal.map((karte, z) => {
    const s = sieg[z] / gezaehlt, p = punkte[z] / gezaehlt;
    return { karte, sieg: s, augen: p, note: s + p * 0.012 + (karte.id === lieb.id ? 0.01 : 0) };
  }).sort((x, y) => y.note - x.note);
  return { karte: zuege[0].karte, zuege, proben: gezaehlt };
}

/** Kontra geben? Nur, wenn der Alleinspieler nach eigener Rechnung meist verliert. */
export function meisterKontra(sp, i, { rng = Math.random, zeitMs = 400 } = {}) {
  if (sp.spiel.art === "ramsch" || sp.spiel.art === "null") return false;
  return siegChance(sp, i, { rng, zeitMs, proben: 40 }) > 0.72;
}
export const meisterRe = (sp, i) => chance(sp.spiel, sp.haende[i], sp.skatAufgenommen ? augenMaske(maske(sp.skat, ordnung(sp.spiel)), ordnung(sp.spiel)) : 8, i === sp.vorhand) > 0.88;

/** Siegchance der eigenen Seite vor dem ersten Stich bzw. am eigenen Zug. */
export function siegChance(sp, i, opt = {}) {
  const kopie = { ...sp, amZug: i, stich: sp.stich };
  if (sp.amZug === i || sp.stich.karten.length === 0) {
    const r = bewerteZuege(kopie, i, opt);
    return r.zuege ? r.zuege[0].sieg : 0.5;
  }
  return 0.5;
}

/* ================================================================ Stärken */
export const STUFEN = {
  1: { name: "Leicht" }, 2: { name: "Mittel", proben: 6, ableiten: false }, 3: { name: "Stark", proben: 24, ableiten: true }, 4: { name: "Meister", proben: 90, ableiten: true },
};
/** Zug eines Computerspielers. Stufe 1 = alte Anfänger-Regeln mit Zufall, sonst Löser mit wachsender Rechentiefe. */
export function meisterKarte(sp, i, stufe, { rng = Math.random, zeitMs = 600 } = {}) {
  if (stufe <= 1) return heuristikKarte(sp, i, { staerke: rng() < 0.3 ? 1 : 2, rng, gedaechtnis: false });
  const s = STUFEN[stufe] ?? STUFEN[4];
  return bewerteZuege(sp, i, { proben: s.proben, ableiten: s.ableiten, zeitMs, rng }).karte;
}
