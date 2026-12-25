// Exakter Skat-Löser (ohne DOM): rechnet bei bekannten Karten aller drei Spieler bestes Spiel beider Seiten aus.
// Karten als Bits einer 32-Bit-Zahl: je Farbe aufsteigend nach Stärke, Trumpf ganz oben. Alpha-Beta mit Stellungsspeicher.
import { RANG, FARBEN } from "./engine.js";
import { AUGEN_JE_RANG } from "./skatregeln.js";

const FARB_FOLGE = [0, 1, 2, RANG.DAME, RANG.KOENIG, RANG.ZEHN, RANG.ASS]; // aufsteigend ohne Bube

/** Kartenordnung für ein Spiel: Bit ↔ Karten-id, Gruppen (Farben/Trumpf), Augen. */
const ordnungen = new Map();
export function ordnung(spiel) {
  const key = spiel.art === "farbe" ? spiel.trumpf : spiel.art === "null" ? "null" : "grand";
  let o = ordnungen.get(key);
  if (o) return o;
  const ids = [], gruppe = [];
  const nebenfarben = spiel.art === "farbe" ? FARBEN.filter((f) => f !== spiel.trumpf) : FARBEN;
  nebenfarben.forEach((f, g) => {
    for (const r of spiel.art === "null" ? [0, 1, 2, 3, 4, 5, 6, 7] : FARB_FOLGE) { ids.push(`${f}-${r}`); gruppe.push(g); }
  });
  const T = nebenfarben.length; // Trumpfgruppe
  if (spiel.art !== "null") {
    if (spiel.art === "farbe") for (const r of FARB_FOLGE) { ids.push(`${spiel.trumpf}-${r}`); gruppe.push(T); }
    for (const f of [...FARBEN].reverse()) { ids.push(`${f}-${RANG.BUBE}`); gruppe.push(T); }
  }
  const bit = new Map(ids.map((id, i) => [id, i]));
  const augen = new Int32Array(ids.map((id) => AUGEN_JE_RANG[+id.split("-")[1]]));
  const masken = new Int32Array(T + 1);
  gruppe.forEach((g, i) => (masken[g] |= 1 << i));
  o = { key, ids, bit, augen, gruppe: new Int32Array(gruppe), masken, trumpf: spiel.art === "null" ? -1 : T, gruppen: [...nebenfarben, "trumpf"], istNull: spiel.art === "null" };
  ordnungen.set(key, o);
  return o;
}
export const maske = (karten, o) => karten.reduce((m, k) => m | (1 << o.bit.get(k.id)), 0);
export const bits = (m) => { const out = []; while (m) { const i = 31 - Math.clz32(m); out.push(i); m &= ~(1 << i); } return out; };

/* ---------------------------------------------------------------- Stellungsspeicher */
const TT_BITS = 19, TT_N = 1 << TT_BITS, TT_M = TT_N - 1;
const ttKey = new Int32Array(TT_N), ttInfo = new Int32Array(TT_N), ttUnten = new Uint8Array(TT_N), ttOben = new Uint8Array(TT_N), ttZug = new Int8Array(TT_N);
let runde = 0;
const HAND = new Int32Array(3);
let O = null, A = 0, AUG = null, GRP = null, MSK = null, TR = -1;
const zuege = new Int32Array(30 * 12 + 64), note = new Int32Array(30 * 12 + 64); // Zuglisten je Suchtiefe
let knoten = 0, grenze = Infinity;
/** Rechengrenze je Stellung: wird sie überschritten, wirft die Suche ZU_LANG. */
export const ZU_LANG = new Error("Stellung zu aufwendig");
export const setzeGrenze = (n) => { grenze = knoten + n; };
export const knotenZahl = () => knoten;

/** Stellung laden: haende = [Maske, Maske, Maske] (inkl. der Karten im laufenden Stich beim jeweiligen Spieler). */
export function ladeStellung(o, haende, alleinspieler) {
  O = o; A = alleinspieler; AUG = o.augen; GRP = o.gruppe; MSK = o.masken; TR = o.trumpf;
  HAND[0] = haende[0]; HAND[1] = haende[1]; HAND[2] = haende[2];
  runde = (runde + 1) & 0xfffffff;
  if (runde === 0) { ttInfo.fill(0); runde = 1; }
}
const schlaegt = (c, best) => (GRP[c] === GRP[best] ? c > best : GRP[c] === TR);
function augenVon(m) { let s = 0; while (m) { const i = 31 - Math.clz32(m); s += AUG[i]; m &= ~(1 << i); } return s; }

/** Züge erzeugen (gleichwertige Karten nur einmal), absteigend nach Vielversprechen sortiert. Gibt Anzahl zurück. */
function erzeuge(basis, spieler, rest, c1, c2, best, bestSp, ttz) {
  const hand = HAND[spieler] & rest;
  let legal = hand;
  if (c1 >= 0) { const b = hand & MSK[GRP[c1]]; if (b) legal = b; }
  const allein = spieler === A;
  let n = 0, vorher = -1, m = legal;
  while (m) {
    const c = 31 - Math.clz32(m); m &= ~(1 << c);
    if (vorher >= 0 && GRP[c] === GRP[vorher] && AUG[c] === AUG[vorher]) {
      // Liegt zwischen den beiden keine fremde Karte, sind sie gleichwertig.
      const zwischen = ((1 << vorher) - 1) & ~((1 << (c + 1)) - 1);
      if (!(zwischen & rest & ~hand)) { vorher = c; continue; }
    }
    vorher = c;
    let w;
    const t = GRP[c] === TR;
    if (c1 < 0) { // ausspielen
      const hoeher = MSK[GRP[c]] & rest & ~hand & ~((1 << c) | ((1 << c) - 1));
      const boss = hoeher === 0;
      if (allein) w = t ? (boss ? 60 : 20 - AUG[c]) : boss ? 40 + AUG[c] : 10 - AUG[c];
      else w = t ? -10 - AUG[c] : boss ? 40 + AUG[c] : 15 - AUG[c];
    } else {
      const sticht = schlaegt(c, best);
      const letzter = c2 >= 0;
      if (sticht) {
        const freundVorn = !allein && bestSp !== A;
        w = freundVorn ? (letzter ? AUG[c] : 5 + AUG[c]) - (t ? 12 : 0) : 50 + (t ? -(AUG[c]) : AUG[c]) + (letzter ? 0 : (c & 7));
      } else {
        const freundVorn = !allein && bestSp !== A;
        w = freundVorn ? 20 + AUG[c] - (t ? 8 : 0) : 10 - AUG[c] - (t ? 6 : 0);
      }
    }
    if (c === ttz) w = 1000;
    // einsortieren
    let j = n++;
    while (j > 0 && note[basis + j - 1] < w) { note[basis + j] = note[basis + j - 1]; zuege[basis + j] = zuege[basis + j - 1]; j--; }
    note[basis + j] = w; zuege[basis + j] = c;
  }
  return n;
}

/* ---------------------------------------------------------------- Augenspiel: künftige Augen des Alleinspielers */
function stichAnfang(rest, vorn, alpha, beta, tiefe) {
  if (rest === 0) return 0;
  const summe = augenVon(rest);
  if (summe <= alpha) return summe;
  if (beta <= 0) return 0;
  if (++knoten > grenze) throw ZU_LANG;
  const hash = (Math.imul(rest ^ (rest >>> 15), 0x9e3779b1) + vorn * 0x5bd1e995) >>> (32 - TT_BITS);
  const info = (runde << 2) | vorn;
  let ttz = -1, unten = 0, oben = summe;
  if (ttKey[hash] === rest && ttInfo[hash] === info) {
    unten = ttUnten[hash]; oben = ttOben[hash]; ttz = ttZug[hash];
    if (unten >= beta) return unten;
    if (oben <= alpha) return oben;
    if (unten === oben) return unten;
  }
  const a0 = alpha, b0 = beta;
  const max = vorn === A;
  const basis = tiefe * 12;
  const n = erzeuge(basis, vorn, rest, -1, -1, -1, -1, ttz);
  let bw = max ? -1 : 1000, bz = zuege[basis];
  for (let i = 0; i < n; i++) {
    const c = zuege[basis + i];
    const v = zweite(rest, vorn, c, alpha, beta, tiefe + 1);
    if (max) { if (v > bw) { bw = v; bz = c; } if (v > alpha) alpha = v; } else { if (v < bw) { bw = v; bz = c; } if (v < beta) beta = v; }
    if (alpha >= beta) break;
  }
  if (bw <= a0) oben = Math.min(oben, bw); else if (bw >= b0) unten = Math.max(unten, bw); else unten = oben = bw;
  ttKey[hash] = rest; ttInfo[hash] = info; ttUnten[hash] = unten; ttOben[hash] = oben; ttZug[hash] = bz;
  return bw;
}
function zweite(rest, vorn, c1, alpha, beta, tiefe) {
  const s = vorn === 2 ? 0 : vorn + 1, max = s === A, basis = tiefe * 12;
  const n = erzeuge(basis, s, rest, c1, -1, c1, vorn, -1);
  let bw = max ? -1 : 1000;
  for (let i = 0; i < n; i++) {
    const c = zuege[basis + i];
    const st = schlaegt(c, c1);
    const v = dritte(rest, vorn, c1, c, st ? c : c1, st ? s : vorn, alpha, beta, tiefe + 1);
    if (max) { if (v > bw) bw = v; if (v > alpha) alpha = v; } else { if (v < bw) bw = v; if (v < beta) beta = v; }
    if (alpha >= beta) break;
  }
  return bw;
}
function dritte(rest, vorn, c1, c2, best, bestSp, alpha, beta, tiefe) {
  const s = vorn === 0 ? 2 : vorn - 1, max = s === A, basis = tiefe * 12;
  const n = erzeuge(basis, s, rest, c1, c2, best, bestSp, -1);
  let bw = max ? -1 : 1000;
  for (let i = 0; i < n; i++) {
    const c = zuege[basis + i];
    const sieger = schlaegt(c, best) ? s : bestSp;
    const p = sieger === A ? AUG[c1] + AUG[c2] + AUG[c] : 0;
    const v = p + stichAnfang(rest & ~((1 << c1) | (1 << c2) | (1 << c)), sieger, alpha - p, beta - p, tiefe + 1);
    if (max) { if (v > bw) bw = v; if (v > alpha) alpha = v; } else { if (v < bw) bw = v; if (v < beta) beta = v; }
    if (alpha >= beta) break;
  }
  return bw;
}
/** Wert nach Zug `c` im laufenden Stich `stich` = [bits], vorn = Ausspieler. Liefert künftige Augen des Alleinspielers (inkl. dieses Stichs). */
export function wertNachZug(rest, vorn, stich, c, alpha, beta) {
  if (stich.length === 0) return zweite(rest, vorn, c, alpha, beta, 1);
  const s2 = (vorn + 1) % 3;
  if (stich.length === 1) {
    const c1 = stich[0], st = schlaegt(c, c1);
    return dritte(rest, vorn, c1, c, st ? c : c1, st ? s2 : vorn, alpha, beta, 2);
  }
  const [c1, c2] = stich, s3 = (vorn + 2) % 3;
  let best = c1, bs = vorn;
  if (schlaegt(c2, best)) { best = c2; bs = s2; }
  if (schlaegt(c, best)) bs = s3;
  const p = bs === A ? AUG[c1] + AUG[c2] + AUG[c] : 0;
  return p + stichAnfang(rest & ~((1 << c1) | (1 << c2) | (1 << c)), bs, alpha - p, beta - p, 3);
}

/* ---------------------------------------------------------------- Null: schafft es der Alleinspieler ohne Stich? */
function nullZuege(basis, spieler, rest, c1, best) {
  const hand = HAND[spieler] & rest;
  let legal = hand;
  if (c1 >= 0) { const b = hand & MSK[GRP[c1]]; if (b) legal = b; }
  const allein = spieler === A;
  let n = 0, vorher = -1, m = legal;
  while (m) {
    const c = 31 - Math.clz32(m); m &= ~(1 << c);
    if (vorher >= 0 && GRP[c] === GRP[vorher]) {
      const zwischen = ((1 << vorher) - 1) & ~((1 << (c + 1)) - 1);
      if (!(zwischen & rest & ~hand)) { vorher = c; continue; }
    }
    vorher = c;
    const r = c & 7;
    let w;
    if (c1 < 0) w = 20 - r;
    else if (GRP[c] === GRP[best]) w = c > best ? (allein ? -50 : 10 - r) : 20 + (allein ? r : -r);
    else w = 10 + r;
    let j = n++;
    while (j > 0 && note[basis + j - 1] < w) { note[basis + j] = note[basis + j - 1]; zuege[basis + j] = zuege[basis + j - 1]; j--; }
    note[basis + j] = w; zuege[basis + j] = c;
  }
  return n;
}
function nStich(rest, vorn, tiefe) { // 1 = Alleinspieler bleibt ohne Stich
  if (rest === 0) return 1;
  knoten++;
  const hash = (Math.imul(rest ^ (rest >>> 15), 0x9e3779b1) + vorn * 0x5bd1e995) >>> (32 - TT_BITS);
  const info = (runde << 2) | vorn;
  if (ttKey[hash] === rest && ttInfo[hash] === info) return ttUnten[hash];
  const allein = vorn === A, basis = tiefe * 12;
  const n = nullZuege(basis, vorn, rest, -1, -1);
  let r = allein ? 0 : 1;
  for (let i = 0; i < n; i++) if (nZweite(rest, vorn, zuege[basis + i], tiefe + 1) === (allein ? 1 : 0)) { r = allein ? 1 : 0; break; }
  ttKey[hash] = rest; ttInfo[hash] = info; ttUnten[hash] = r;
  return r;
}
function nZweite(rest, vorn, c1, tiefe) {
  const s = vorn === 2 ? 0 : vorn + 1, allein = s === A, basis = tiefe * 12;
  const n = nullZuege(basis, s, rest, c1, c1);
  for (let i = 0; i < n; i++) {
    const c = zuege[basis + i], st = schlaegt(c, c1);
    if (nDritte(rest, vorn, c1, c, st ? c : c1, st ? s : vorn, tiefe + 1) === (allein ? 1 : 0)) return allein ? 1 : 0;
  }
  return allein ? 0 : 1;
}
function nDritte(rest, vorn, c1, c2, best, bestSp, tiefe) {
  const s = vorn === 0 ? 2 : vorn - 1, allein = s === A, basis = tiefe * 12;
  const n = nullZuege(basis, s, rest, c1, best);
  for (let i = 0; i < n; i++) {
    const c = zuege[basis + i], sieger = schlaegt(c, best) ? s : bestSp;
    const v = sieger === A ? 0 : nStich(rest & ~((1 << c1) | (1 << c2) | (1 << c)), sieger, tiefe + 1);
    if (v === (allein ? 1 : 0)) return v;
  }
  return allein ? 0 : 1;
}
export function nullNachZug(rest, vorn, stich, c) {
  if (stich.length === 0) return nZweite(rest, vorn, c, 1);
  const s2 = (vorn + 1) % 3;
  if (stich.length === 1) { const c1 = stich[0], st = schlaegt(c, c1); return nDritte(rest, vorn, c1, c, st ? c : c1, st ? s2 : vorn, 2); }
  const [c1, c2] = stich;
  let best = c1, bs = vorn;
  if (schlaegt(c2, best)) { best = c2; bs = s2; }
  if (schlaegt(c, best)) bs = (vorn + 2) % 3;
  return bs === A ? 0 : nStich(rest & ~((1 << c1) | (1 << c2) | (1 << c)), bs, 3);
}
