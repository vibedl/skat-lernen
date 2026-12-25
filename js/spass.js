// Spaß-Bausteine: Töne (WebAudio, ohne Dateien), Konfetti, Ränge/Erfahrung, Abzeichen, Gesichter, Sprechblasen.
import { h, speicher } from "./ui.js";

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

/* ================================================================ Konfetti */
export function konfetti({ dauer = 2200, anzahl = 120 } = {}) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = h("canvas.konfetti");
  document.body.append(c);
  const dpr = Math.min(2, devicePixelRatio || 1);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  const g = c.getContext("2d"); g.scale(dpr, dpr);
  const farben = ["#e5b84a", "#c8321f", "#1f5fb0", "#f3eee2", "#7cc27e", "#f28c28"];
  const teile = Array.from({ length: anzahl }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * innerWidth * 0.5, y: innerHeight * 0.35,
    vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4, r: 4 + Math.random() * 5, w: Math.random() * Math.PI, dw: (Math.random() - 0.5) * 0.3, f: farben[Math.floor(Math.random() * farben.length)],
  }));
  const start = performance.now();
  const lauf = (t) => {
    const el = t - start;
    g.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of teile) {
      p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.w += p.dw;
      g.save(); g.translate(p.x, p.y); g.rotate(p.w); g.fillStyle = p.f; g.globalAlpha = Math.max(0, 1 - el / dauer);
      g.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); g.restore();
    }
    if (el < dauer) requestAnimationFrame(lauf); else c.remove();
  };
  requestAnimationFrame(lauf);
}

/* ================================================================ Erfahrung, Ränge, Abzeichen */
export const RAENGE = [
  { ab: 0, name: "Kiebitz", text: "Schaut noch zu – aber nicht mehr lange." },
  { ab: 120, name: "Anfänger", text: "Kennt die Karten und die Augen." },
  { ab: 350, name: "Skatfreund", text: "Reizt mit und bedient richtig." },
  { ab: 800, name: "Vereinsspieler", text: "Zählt Spitzen im Kopf." },
  { ab: 1600, name: "Skatmeister", text: "Spielt Grand mit zwei Buben." },
  { ab: 3200, name: "Altmeister", text: "Die Legende vom Stammtisch." },
];
export const ABZEICHEN = [
  { id: "erstes-spiel", name: "Erstes Spiel", icon: "1.", text: "Ein Spiel bis zur Abrechnung gespielt." },
  { id: "erster-sieg", name: "Erster Sieg", icon: "61", text: "Als Alleinspieler gewonnen." },
  { id: "verteidiger", name: "Verteidiger", icon: "60", text: "Fünfmal den Alleinspieler besiegt." },
  { id: "schneider", name: "Schneider!", icon: "90", text: "Ein Spiel mit 90 Augen oder mehr gewonnen." },
  { id: "grand", name: "Grandios", icon: "Gr", text: "Einen Grand gewonnen." },
  { id: "null", name: "Null problemo", icon: "0", text: "Ein Nullspiel gewonnen." },
  { id: "hand", name: "Aus der Hand", icon: "H", text: "Ein Handspiel gewonnen." },
  { id: "zehn-von-zehn", name: "Zehn von zehn", icon: "10", text: "Eine Übung fehlerfrei." },
  { id: "serie", name: "Lauf", icon: "×10", text: "Zehn Übungsaufgaben in Folge richtig." },
  { id: "leseratte", name: "Alles gelesen", icon: "Abc", text: "Alle acht Kapitel geöffnet." },
  { id: "stammgast", name: "Stammgast", icon: "20", text: "Zwanzig Spiele gespielt." },
  { id: "der-alte", name: "Der Alte", icon: "4B", text: "Mit vier Buben auf der Hand gespielt." },
  { id: "fehlerfrei", name: "Fehlerfrei", icon: "✓", text: "Ein Spiel ohne schwachen Zug gewonnen." },
  { id: "raetsel", name: "Endspiel-Kenner", icon: "?", text: "25 Endspiel-Rätsel gelöst." },
  { id: "meister", name: "Meisterschlag", icon: "M", text: "Als Alleinspieler gegen Meister gewonnen." },
];
/** Geprägte Messing-Medaille */
export const medaille = (text) => h("span.ab-icon", { text });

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

/** Abzeichen-Einblendung oben. */
export function zeigeAbzeichen(a) {
  klang.abzeichen();
  const el = h("div.abzeichen-toast", {}, medaille(a.icon), h("div", {}, h("b", { text: `Abzeichen: ${a.name}` }), h("span", { text: a.text })));
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add("sichtbar"));
  setTimeout(() => { el.classList.remove("sichtbar"); setTimeout(() => el.remove(), 400); }, 3200);
}
export function zeigeAufstieg(r) {
  konfetti({ anzahl: 160 });
  const el = h("div.abzeichen-toast.aufstieg", {}, medaille("★"), h("div", {}, h("b", { text: `Neuer Rang: ${r.name}` }), h("span", { text: r.text })));
  document.body.append(el);
  requestAnimationFrame(() => el.classList.add("sichtbar"));
  setTimeout(() => { el.classList.remove("sichtbar"); setTimeout(() => el.remove(), 400); }, 3600);
}

/* ================================================================ Gesichter und Sprechblasen */
/** Porträt als SVG. laune: "neutral" | "froh" | "sauer" | "denkt" | "stolz" */
export function gesicht(wer, laune = "neutral") {
  const lena = wer === "Lena", T = "#2a1f18";
  const brauen = { sauer: "M34 42l9 3M66 42l-9 3", denkt: "M34 41q4-3 9-1M57 44q5-2 9 0", stolz: "M34 40q4-4 9-2M57 38q5-2 9 2", froh: "M34 40q4-4 9-1M57 39q5-3 9 1" }[laune] ?? "M34 42q4-3 9-1M57 41q5-2 9 1";
  const augen = laune === "froh" ? `<path d="M35 49q3.500-4 7 0M58 49q3.500-4 7 0" stroke="${T}" stroke-width="2.200" fill="none" stroke-linecap="round"/>`
    : `<g fill="#fff"><ellipse cx="38.500" cy="49" rx="4" ry="3.200"/><ellipse cx="61.500" cy="49" rx="4" ry="3.200"/></g><g fill="${T}"><circle cx="${laune === "denkt" ? 40 : 38.5}" cy="${laune === "denkt" ? 47.6 : 49}" r="2.100"/><circle cx="${laune === "denkt" ? 63 : 61.5}" cy="${laune === "denkt" ? 47.6 : 49}" r="2.100"/></g>`;
  const mund = { froh: '<path d="M41 62q9 11 18 0z" fill="#7d2418"/><path d="M43 62.500h14l-1 2.500H44z" fill="#fff"/>', sauer: `<path d="M43 66q7-5 14 0" stroke="#7d2418" stroke-width="2.200" fill="none" stroke-linecap="round"/>`, denkt: `<path d="M45 64.500q5-1 9 .5" stroke="#7d2418" stroke-width="2.200" fill="none" stroke-linecap="round"/>`, stolz: `<path d="M42 62q9 6 17-1" stroke="#7d2418" stroke-width="2.200" fill="none" stroke-linecap="round"/>` }[laune] ?? `<path d="M43 63q7 3.500 14 0" stroke="#7d2418" stroke-width="2.200" fill="none" stroke-linecap="round"/>`;
  const haut = lena ? "#f0c6a0" : "#dcab80", schatten = lena ? "#dda878" : "#c08c60";
  const hals = `<path d="M42 66h16v14q-8 7-16 0z" fill="${schatten}"/>`;
  const kopf = `<path d="M28 45c0-15 9-23 22-23s22 8 22 23c0 16-10 29-22 29S28 61 28 45z" fill="${haut}"/><path d="M50 49v7l-3 1.500" stroke="${schatten}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  const wange = '<g fill="#e08a6a" opacity=".35"><circle cx="34.500" cy="58" r="4.500"/><circle cx="65.500" cy="58" r="4.500"/></g>';
  const bild = lena
    ? `<path d="M50 13c-20 0-29 14-28 32 .5 12-3 22-6 29 10 4 58 4 68 0-3-7-6.500-17-6-29 1-18-8-32-28-32z" fill="#8c3b1c"/><path d="M10 100c2-17 14-22 28-24q12 9 24 0c14 2 26 7 28 24z" fill="#b3392a"/>${hals}<path d="M38 76q12 12 24 0l4 1.500q-16 17-32 0z" fill="#f3e6cf"/>${kopf}${wange}<path d="M27 47c-1-16 8-26 23-26s24 10 23 26c-3-7-9-12-15-17-7 6-19 9-31 17z" fill="#a4491f"/><path d="M58 30c6 4 11 8 15 17" stroke="#7a3014" stroke-width="1.500" fill="none"/><g fill="#e5b84a"><circle cx="27.500" cy="59" r="2.600"/><circle cx="72.500" cy="59" r="2.600"/></g>`
    : `<path d="M8 100c2-17 15-22 30-24q12 9 24 0c15 2 28 7 30 24z" fill="#2f4f6b"/>${hals}<path d="M36 76l14 12 14-12 5 2-13 17-6-6-6 6-13-17z" fill="#e9e2d2"/>${kopf}<path d="M28 50c1 17 9 27 22 27s21-10 22-27c-2 6-4 9-8 10-4-3-9-3.500-14-3.500S40 57 36 60c-4-1-6-4-8-10z" fill="#4a3a30"/><path d="M27 45c-2-17 8-27 23-27 16 0 25 10 23 27-2-6-4-9-6-13-10 2-22 1-30-4-5 4-8 10-10 17z" fill="#3a2d26"/><g fill="none" stroke="#c99b3c" stroke-width="1.800"><circle cx="38.500" cy="49" r="7"/><circle cx="61.500" cy="49" r="7"/><path d="M45.500 48q4.500-2.500 9 0"/></g>`;
  return h("span.gesicht", { html: `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><clipPath id="rund-${wer}"><circle cx="50" cy="50" r="48"/></clipPath></defs><g clip-path="url(#rund-${wer})"><rect width="100" height="100" fill="${lena ? "#dcc48e" : "#a9bcae"}"/>${bild}<path d="${brauen}" stroke="${lena ? "#7a3014" : "#2f241e"}" stroke-width="2.400" fill="none" stroke-linecap="round"/>${augen}${mund}</g><circle cx="50" cy="50" r="48" fill="none" stroke="#e5b84a" stroke-width="3"/></svg>` });
}

/** Sprechblase an ein Element hängen (kurz sichtbar). */
export function sprechblase(an, text, { ms = 1800, klasse = "" } = {}) {
  an.querySelectorAll(".blase").forEach((b) => b.remove());
  const b = h(`div.blase${klasse ? "." + klasse : ""}${text.length > 13 ? ".lang" : ""}`, { text });
  an.append(b);
  requestAnimationFrame(() => b.classList.add("sichtbar"));
  if (ms > 0) setTimeout(() => { b.classList.remove("sichtbar"); setTimeout(() => b.remove(), 250); }, ms);
  return b;
}

/** Zufälliger Spruch für eine Situation. */
const SPRUECHE = {
  passe: ["Passe.", "Weg.", "Nee, nicht damit.", "Passe – spiel du."],
  ja: ["Ja!", "Ja, hab ich.", "Mhm, ja."],
  stichGewonnen: ["Hab ich!", "Meiner.", "Danke schön!", "Das nehm ich."],
  stichVerloren: ["Mist.", "Hm.", "Na gut.", "Oha."],
  schmieren: ["Für dich!", "Da, nimm."],
  spielGewonnen: ["Jawoll!", "Das war meins.", "Gewonnen!"],
  spielVerloren: ["Verflixt.", "Zu hoch gepokert.", "Nächstes Mal."],
  gegnerVerloren: ["Gut gespielt!", "Du wirst besser.", "Respekt."],
  denkt: ["Hmm …", "Moment …", "Mal sehen …"],
};
export const spruch = (art) => { const a = SPRUECHE[art] ?? ["…"]; return a[Math.floor(Math.random() * a.length)]; };
