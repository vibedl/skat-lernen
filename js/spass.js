// Spaß-Bausteine: Töne (WebAudio, ohne Dateien), Konfetti, Ränge/Erfahrung, Abzeichen, Gesichter, Sprechblasen.
import { h, speicher } from "./ui.js";
import { FORM } from "./deck.js";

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
export function konfetti({ dauer = 2600, anzahl = 130 } = {}) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const c = h("canvas.konfetti");
  document.body.append(c);
  const dpr = Math.min(2, devicePixelRatio || 1);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  const g = c.getContext("2d"); g.scale(dpr, dpr);
  const farben = ["#ffc21a", "#ff4d63", "#4d86ff", "#ffffff", "#2fd49b", "#ff8a3d"];
  const formen = Object.values(FORM).map((f) => new Path2D(f.match(/ d="([^"]+)"/)[1])); // Herz, Pik, Kreuz, Karo
  const teile = Array.from({ length: anzahl }, () => ({
    x: innerWidth / 2 + (Math.random() - 0.5) * innerWidth * 0.5, y: innerHeight * 0.35,
    vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4, r: 0.5 + Math.random() * 0.8, form: formen[Math.floor(Math.random() * 4)], w: Math.random() * Math.PI, dw: (Math.random() - 0.5) * 0.3, f: farben[Math.floor(Math.random() * farben.length)],
  }));
  const start = performance.now();
  const lauf = (t) => {
    const el = t - start;
    g.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of teile) {
      p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.vx *= 0.99; p.w += p.dw;
      g.save(); g.translate(p.x, p.y); g.rotate(p.w); g.fillStyle = p.f; g.globalAlpha = Math.max(0, 1 - el / dauer);
      g.scale(p.r * Math.cos(p.w * 1.7), p.r); g.translate(-12, -12); g.fill(p.form); g.restore();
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
/** Lena und Max als Figur, die über ihren Farbkreis hinausragt. laune: "neutral" | "froh" | "sauer" | "denkt" | "stolz" */
export function gesicht(wer, laune = "neutral") {
  const lena = wer === "Lena", T = "#24103a", haar = lena ? "#ff7a3d" : T, blick = { denkt: [1.6, -2.6], stolz: [0, 1], sauer: [0, 1.4] }[laune] ?? [0, 0];
  const brauen = { sauer: "M39 48l13 5M81 48l-13 5", denkt: "M39 45q7-5 13-2M68 50h13", stolz: "M39 45q7-6 13-2M68 43q7-4 13 2", froh: "M39 44q6-6 13-2M68 42q7-4 13 2" }[laune] ?? "M40 47q6-4 12-1M68 46q6-3 12 1";
  const augen = laune === "froh" ? `<path d="M40 58q6-8 12 0M68 58q6-8 12 0" stroke="${T}" stroke-width="4" fill="none" stroke-linecap="round"/>`
    : `<circle cx="46" cy="58" r="7" fill="#fff"/><circle cx="74" cy="58" r="7" fill="#fff"/><g fill="${T}" transform="translate(${blick[0]} ${blick[1]})"><circle cx="46" cy="58" r="3.600"/><circle cx="74" cy="58" r="3.600"/></g>${laune === "stolz" ? `<path d="M38 57a8 8 0 0 1 16 0zM66 57a8 8 0 0 1 16 0z" fill="${lena ? "#f7bd95" : "#d99a6c"}"/>` : ""}`;
  const mund = { froh: `<path d="M47 71h26c0 10-5 15-13 15s-13-5-13-15z" fill="${T}"/><path d="M53 82q7-6 14 0-7 6-14 0z" fill="#ff5a6e"/>`, sauer: `<path d="M50 80q10-8 20 0" stroke="${T}" stroke-width="4" fill="none" stroke-linecap="round"/>`, denkt: `<circle cx="64" cy="77" r="4" fill="${T}"/>`, stolz: `<path d="M50 74q12 9 22-3" stroke="${T}" stroke-width="4" fill="none" stroke-linecap="round"/>` }[laune] ?? `<path d="M51 75q9 6 18 0" stroke="${T}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  const haut = lena ? "#ffd3b0" : "#e8ad80", schatten = lena ? "#f7bd95" : "#d0915f";
  const bild = lena
    ? `<path d="M60 8C30 8 19 28 20 52c1 18-10 24-8 40 2 14 18 16 28 12h40c10 4 26 2 28-12 2-16-9-22-8-40 1-24-10-44-40-44z" fill="${haar}"/><path d="M12 130c0-22 16-32 48-32s48 10 48 32z" fill="#ffc21a"/><path d="M50 84h20v18q-10 9-20 0z" fill="${schatten}"/><path d="M42 98q18 20 36 0l6 2q-24 30-48 0z" fill="#fff"/>
      <rect x="32" y="26" width="56" height="66" rx="27" fill="${haut}"/><path d="M29 54c-3-24 8-37 31-37s34 13 31 37c-12-3-22-10-29-20-7 11-18 18-33 20z" fill="${haar}"/><circle cx="29" cy="74" r="5" fill="#7a2bd6"/><circle cx="91" cy="74" r="5" fill="#7a2bd6"/><g fill="#ff8a7a" opacity=".55"><circle cx="40" cy="70" r="5"/><circle cx="80" cy="70" r="5"/></g>`
    : `<path d="M8 130c0-22 18-32 52-32s52 10 52 32z" fill="#1557e6"/><path d="M48 84h24v18q-12 9-24 0z" fill="${schatten}"/><path d="M40 99l20 17 20-17 8 4-28 27-28-27z" fill="#fff"/><rect x="31" y="24" width="58" height="66" rx="26" fill="${haut}"/>
      <path d="M31 54h7c2 11 8 13 22 13s20-2 22-13h7c3 28-8 44-29 44S28 82 31 54z" fill="${T}"/><path d="M45 69h30c0 12-6 18-15 18s-15-6-15-18z" fill="${haut}"/><path d="M29 44c-3-23 9-35 31-35s34 12 31 35z" fill="#7a2bd6"/><rect x="26" y="37" width="68" height="12" rx="6" fill="#a866f5"/><circle cx="60" cy="8" r="7" fill="#fff"/>`;
  return h(`span.gesicht.${laune}`, { html: `<svg viewBox="0 0 120 124" aria-hidden="true"><defs><clipPath id="platz-${wer}"><path d="M0-10h120v76a56 56 0 0 1-120 0z" transform="translate(4 0) scale(.933 1)"/></clipPath></defs><circle cx="60" cy="67" r="54" fill="${lena ? "#ffb3cf" : "#8ff0cf"}"/><g clip-path="url(#platz-${wer})"><g class="figur-kopf">${bild}<path d="${brauen}" stroke="${lena ? "#b8481b" : T}" stroke-width="4" fill="none" stroke-linecap="round"/><g class="augen">${augen}</g>${mund}</g></g></svg>` });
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
