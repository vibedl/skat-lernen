// Lernt js/gewichte.js aus Partien (logistische Regression): node werkzeug/lernen.mjs daten1.jsonl [daten2.jsonl …]
// Farbmuster bestehen aus Grundmerkmalen (Ass, Zehn, Länge, blank …) plus kleiner Korrektur je Muster –
// so werden auch seltene Muster vernünftig eingeschätzt. Gespeichert wird die fertige Tabelle.
import { readFileSync, writeFileSync } from "node:fs";
import { MERKMALE } from "../js/blatt.js";
const zeilen = process.argv.slice(2).flatMap((f) => readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((z) => JSON.parse(z)));
const an = (m, b) => (m >> b) & 1, zahl = (m) => { let n = 0; while (m) { m &= m - 1; n++; } return n; };
function farbGrund(m) { // Bits 7 8 9 D K 10 A
  const n = zahl(m), A = an(m, 6), Z = an(m, 5), K = an(m, 4), D = an(m, 3), klein = n - A - Z - K - D;
  return [A, Z, K, D, klein, n === 0, n === 1 && !A, A && Z, A && Z && K, Z && !A && n === 1, Z && !A && n === 2, Z && !A && n >= 3, A && n === 1, A && !Z && n >= 3, !A && !Z && n >= 2, A && n >= 4].map(Number);
}
function nullGrund(m) { // Bits 7 8 9 10 B D K A
  const r = []; for (let b = 0; b < 8; b++) if (an(m, b)) r.push(b);
  let luecke = 0, risiko = 0; r.forEach((x, i) => { luecke += Math.max(0, x - 2 * i); if (x > 2 * i) risiko++; });
  return [r.length === 0, r.length, risiko, luecke / 3, risiko === 0, r[0] > 0, r[0] > 1, r[0] > 2, r.length === 1 && r[0] > 2, r.length === 1 && r[0] > 4, r[1] > 2, r[1] > 4, r[2] > 4, r.length >= 4 && r[0] > 0].map(Number);
}
const aus = {};
for (const art of ["farbe", "grand", "null"]) {
  const G = MERKMALE[art], [von, bis, grund] = art === "farbe" ? [30, 158, farbGrund] : art === "grand" ? [32, 160, farbGrund] : [0, 256, nullGrund];
  const extra = grund(0).length, zusatz = [];
  for (let i = 0; i < bis - von; i++) zusatz[i] = grund(i).flatMap((v, j) => (v ? [[G + j, v]] : []));
  if (art !== "null") for (let b = 0; b < 16; b++) { zusatz["b" + b] = [0, 1, 2, 3].flatMap((k) => (an(b, k) ? [[G + extra + k, 1]] : [])).concat([[G + extra + 4, zahl(b) / 2]]); }
  const erweitert = (m) => m.flatMap(([k, v]) => (k >= von && k < bis ? [[k, v], ...zusatz[k - von]] : art === "farbe" && k < 16 ? [[k, v], ...zusatz["b" + k]] : art === "farbe" && k >= 16 && k < 28 ? [[k, v], [G + extra + 5, (k - 22) / 2]] : art === "grand" && k < 32 ? [[k, v], ...zusatz["b" + (k & 15)], [G + extra + 5, k >> 4]] : [[k, v]]));
  const N = G + extra + 6;
  const d = zeilen.filter((z) => z[0] === art).map((z, i) => ({ m: erweitert(z[1]), y: z[2], test: i % 10 === 0 }));
  const w = new Float64Array(N), p = (x) => { let s = 0; for (const [k, v] of x.m) s += w[k] * v; return 1 / (1 + Math.exp(-s)); };
  const tr = d.filter((x) => !x.test), te = d.filter((x) => x.test);
  // Korrekturen je Muster stark, Grundmerkmale schwach gegen 0 ziehen: L2 über volle Durchläufe mit fallender Schrittweite
  const einzeln = (k) => k < G && !((art === "farbe" && (k === 28 || k === 29 || k >= 158)) || (art === "grand" && k >= 160) || (art === "null" && k === 256));
  const n = tr.length, haeuf = new Float64Array(N); for (const x of tr) for (const [k] of x.m) haeuf[k]++;
  const E = 40;
  for (let e = 0; e < E; e++) { const lr = 0.03 * (1 - e / E) + 0.001;
    for (let i = 0; i < n; i++) { const x = tr[Math.floor(Math.random() * n)], f = p(x) - x.y; for (const [k, v] of x.m) w[k] -= lr * (f * v + (einzeln(k) ? 6 : 0.5) * w[k] / haeuf[k]); } }
  const ll = (s, q) => -s.reduce((a, x) => a + Math.log(Math.max(1e-6, x.y ? q(x) : 1 - q(x))), 0) / s.length, basis = tr.reduce((a, x) => a + x.y, 0) / n;
  console.log(art, `${d.length} Partien, gewonnen ${(basis * 100).toFixed(0)} % · Fehlermaß Test ${ll(te, p).toFixed(3)} (nur Durchschnitt: ${ll(te, () => basis).toFixed(3)})`);
  const e = [0, .2, .4, .6, .8, .9, 1.01];
  console.log("  Vorhersage→wirklich:", e.slice(0, 6).map((u, i) => { const s = te.filter((x) => p(x) >= u && p(x) < e[i + 1]); return s.length ? `${(s.reduce((a, x) => a + p(x), 0) / s.length * 100).toFixed(0)}→${(s.reduce((a, x) => a + x.y, 0) / s.length * 100).toFixed(0)} % (${s.length})` : "–"; }).join(" · "));
  // Tabelle backen
  const t = [...w.slice(0, G)];
  for (let i = von; i < bis; i++) for (const [k, v] of zusatz[i - von]) t[i] += w[k] * v;
  if (art === "farbe") { for (let b = 0; b < 16; b++) for (const [k, v] of zusatz["b" + b]) t[b] += w[k] * v; for (let k = 16; k < 28; k++) t[k] += w[G + extra + 5] * (k - 22) / 2; }
  if (art === "grand") for (let b = 0; b < 32; b++) { for (const [k, v] of zusatz["b" + (b & 15)]) t[b] += w[k] * v; t[b] += w[G + extra + 5] * (b >> 4); }
  aus[art] = t.map((x) => +x.toFixed(3));
}
writeFileSync(new URL("../js/gewichte.js", import.meta.url), `// Automatisch gelernt (werkzeug/lernen.mjs) aus ${zeilen.length} selbst gespielten Partien – nicht von Hand ändern.\nexport const GEWICHTE = ${JSON.stringify(aus)};\n`);
