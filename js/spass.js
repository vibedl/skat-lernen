// Töne (WebAudio, ohne Dateien), Rang und Erfahrung, Abzeichen.
import { speicher } from "./ui.js";

/* ================================================================ Töne */
let ctx = null;
let tonAn = speicher.lies("ton", true);
export const setzeTon = (an) => { tonAn = an; speicher.schreib("ton", an); };
export const istTonAn = () => tonAn;
function audio() {
  if (!tonAn) return null;
  try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === "suspended") ctx.resume(); return ctx; } catch { return null; }
}
function ton(freq, { dauer = 0.12, typ = "sine", laut = 0.18, start = 0, abfall = true } = {}) {
  const c = audio(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = typ; o.frequency.value = freq;
  const t = c.currentTime + start;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(laut, t + 0.01);
  if (abfall) g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dauer + 0.02);
}
export const klang = {
  karte() { ton(180, { dauer: 0.06, typ: "triangle", laut: 0.12 }); ton(900, { dauer: 0.03, typ: "square", laut: 0.03 }); },
  tipp() { ton(660, { dauer: 0.08 }); },
  stich(gewonnen) { if (gewonnen) { ton(523, { dauer: 0.1 }); ton(784, { dauer: 0.16, start: 0.08 }); } else ton(220, { dauer: 0.14, typ: "triangle", laut: 0.1 }); },
  richtig() { ton(659, { dauer: 0.1 }); ton(988, { dauer: 0.18, start: 0.09 }); },
  falsch() { ton(196, { dauer: 0.2, typ: "sawtooth", laut: 0.06 }); ton(165, { dauer: 0.25, typ: "sawtooth", laut: 0.06, start: 0.12 }); },
  sieg() { [523, 659, 784, 1047].forEach((f, i) => ton(f, { dauer: 0.25, start: i * 0.11, laut: 0.16 })); ton(1319, { dauer: 0.5, start: 0.45, laut: 0.14 }); },
  niederlage() { ton(330, { dauer: 0.3, typ: "triangle" }); ton(262, { dauer: 0.5, start: 0.25, typ: "triangle" }); },
  abzeichen() { [880, 1109, 1319, 1760].forEach((f, i) => ton(f, { dauer: 0.2, start: i * 0.07, laut: 0.12 })); },
  reiz() { ton(440, { dauer: 0.07, typ: "triangle", laut: 0.08 }); },
};

/* ================================================================ Erfahrung, Ränge, Abzeichen */
export const RAENGE = [
  { ab: 0, name: "Kiebitz" }, { ab: 120, name: "Anfänger" }, { ab: 350, name: "Skatfreund" },
  { ab: 800, name: "Vereinsspieler" }, { ab: 1600, name: "Skatmeister" }, { ab: 3200, name: "Altmeister" },
];
export const ABZEICHEN = [
  { id: "erstes-spiel", name: "Erstes Spiel", text: "Ein Spiel bis zur Abrechnung gespielt" },
  { id: "erster-sieg", name: "Erster Sieg", text: "Als Alleinspieler gewonnen" },
  { id: "verteidiger", name: "Verteidiger", text: "Fünfmal den Alleinspieler besiegt" },
  { id: "schneider", name: "Schneider", text: "Ein Spiel mit 90 Augen oder mehr gewonnen" },
  { id: "grand", name: "Grand gewonnen", text: "Einen Grand gewonnen" },
  { id: "null", name: "Null gewonnen", text: "Ein Nullspiel gewonnen" },
  { id: "hand", name: "Aus der Hand", text: "Ein Handspiel gewonnen" },
  { id: "zehn-von-zehn", name: "Zehn von zehn", text: "Eine Übung ohne Fehler" },
  { id: "serie", name: "Zehn in Folge", text: "Zehn Übungsaufgaben nacheinander richtig" },
  { id: "leseratte", name: "Alles gelesen", text: "Alle acht Kapitel geöffnet" },
  { id: "stammgast", name: "Zwanzig Spiele", text: "Zwanzig Spiele gespielt" },
  { id: "der-alte", name: "Vier Buben", text: "Mit vier Buben auf der Hand gespielt" },
  { id: "fehlerfrei", name: "Fehlerfrei", text: "Ein Spiel ohne schwachen Zug gewonnen" },
  { id: "raetsel", name: "Endspiel-Kenner", text: "25 Endspiel-Rätsel gelöst" },
  { id: "meister", name: "Meister besiegt", text: "Als Alleinspieler gegen die Stufe Meister gewonnen" },
];

export function fortschritt() {
  return speicher.lies("fortschritt", { xp: 0, abzeichen: [], zaehler: {} });
}
function speichere(f) { speicher.schreib("fortschritt", f); }
export function rang(xp = fortschritt().xp) {
  let r = RAENGE[0], naechster = RAENGE[1];
  for (let i = 0; i < RAENGE.length; i++) if (xp >= RAENGE[i].ab) { r = RAENGE[i]; naechster = RAENGE[i + 1] ?? null; }
  const anteil = naechster ? (xp - r.ab) / (naechster.ab - r.ab) : 1;
  return { ...r, xp, naechster, anteil };
}
const hoerer = new Set();
export const aufFortschritt = (fn) => hoerer.add(fn);
function melde(ereignis) { for (const fn of hoerer) fn(ereignis); }

/** Erfahrung gutschreiben. Gibt {xp, aufgestiegen: Rang|null} zurück. */
export function gibXp(punkte, grund = "") {
  const f = fortschritt();
  const vorher = rang(f.xp).name;
  f.xp += Math.max(0, Math.round(punkte));
  speichere(f);
  const nachher = rang(f.xp);
  const aufgestiegen = nachher.name !== vorher ? nachher : null;
  melde({ typ: "xp", punkte, grund, aufgestiegen });
  return { xp: f.xp, aufgestiegen };
}
/** Zähler erhöhen (z. B. "spiele", "verteidigt"). */
export function zaehle(key, um = 1) {
  const f = fortschritt();
  f.zaehler[key] = (f.zaehler[key] ?? 0) + um;
  speichere(f);
  return f.zaehler[key];
}
export const zaehler = (key) => fortschritt().zaehler[key] ?? 0;
/** Abzeichen verleihen (einmalig). Gibt das Abzeichen zurück, wenn neu. */
export function verleihe(id) {
  const f = fortschritt();
  if (f.abzeichen.includes(id)) return null;
  const a = ABZEICHEN.find((x) => x.id === id);
  if (!a) return null;
  f.abzeichen.push(id); f.xp += 50; speichere(f);
  melde({ typ: "abzeichen", abzeichen: a });
  return a;
}
export const hatAbzeichen = (id) => fortschritt().abzeichen.includes(id);
