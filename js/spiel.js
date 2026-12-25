// Skat gegen zwei Computer (Lena und Max) mit Lernhilfe. Regeln: skatregeln.js, Computer: skatki.js.
import { h, sleep, debounced, speicher } from "./ui.js";
import { karteElement, kartenName, BLAETTER, farbSymbol, farbForm, neuesDeck } from "./deck.js";
import { denkpause } from "./engine.js";
import {
  neuesSkatSpiel, reizFrage, reizAntwort, reizErgebnis, nimmSkat, druecke, sageAn, starteRamsch,
  spieleKarte, gueltigeKarten, spielErgebnis, sortiereSkatHand, spielName, farbNameSkat, neuesSpielObjekt,
  spitzen, spielwert, nullWert, istBube, augenSumme, bedienFarbe, istTrumpf, schlaegt, stichSieger, kartenStaerke, reizwerte,
} from "./skatregeln.js";
import { merkeGebot } from "./meister.js";
import { SPIELE } from "./blatt.js";
import { denke } from "./denker.js";
import { ICON, blatt, begriffeVerlinken, popupZu } from "./buehne.js";
import { zeichen, PORTRAET } from "./zeichen.js";
import { flieg, sammle, teileAus, gleite, decktAuf, hupf, zaehleHoch, erscheine } from "./flug.js";
import { klang, gibXp, zaehle, verleihe } from "./spass.js";

export const NAMEN = ["Du", "Lena", "Max"];
const BLATT = "franzoesisch";
const FARBEN_UI = BLAETTER[BLATT].farben;

export const STANDARD = { hilfe: "voll", staerke: 2, ramsch: false, kontra: false, direkt: false };

const istPartei = (sp, i, j) => (sp.spiel?.art === "ramsch" ? i === j : i === j || (i !== sp.alleinspieler && j !== sp.alleinspieler));

/** Warum hat diese Karte den Stich gewonnen? */
export function stichErklaerung(st, spiel) {
  const sieger = st.karten[stichSieger(st.karten, spiel)];
  const erste = st.karten[0];
  if (spiel.art === "null") return `Im Null gewinnt die höchste Karte der angespielten Farbe (A K D B 10 9 8 7): ${kartenName(sieger)}.`;
  if (spiel.art === "ramsch") return `${kartenName(sieger)} war die höchste Karte – im Ramsch sind nur die Buben Trumpf.`;
  if (istTrumpf(sieger, spiel) && !istTrumpf(erste, spiel)) return `${kartenName(sieger)} ist Trumpf und sticht ${farbNameSkat(erste.farbe, BLATT)}.`;
  if (istTrumpf(sieger, spiel)) return `Trumpf wurde angespielt – der höchste Trumpf gewinnt: ${kartenName(sieger)}.`;
  return `Kein Trumpf im Stich – die höchste ${farbNameSkat(erste.farbe, BLATT)}-Karte gewinnt: ${kartenName(sieger)}.`;
}

/** Kurze Begründung für einen Tipp. */
function tippGrund(sp, karte) {
  const spiel = sp.spiel;
  const pos = sp.stich.karten.length;
  const allein = sp.alleinspieler === 0;
  if (spiel.art === "null") return allein ? "Im Null bleibst du möglichst klein." : "Damit zwingst du den Alleinspieler, hoch zu gehen.";
  if (pos === 0) {
    if (istTrumpf(karte, spiel)) return allein ? "Die Gegner müssen Trumpf zugeben und werden ihre Trümpfe los." : "Trumpf ausspielen passt hier am besten.";
    if (karte.rang === 7) return "Das Ass ist die höchste Karte der Farbe und bringt 11 Augen.";
    return augenSumme([karte]) >= 3 ? "Diese Farbe jetzt anspielen: Später bringt dir die Karte weniger." : "Eine kleine Karte kostet wenig, und die anderen müssen zuerst Farbe zeigen.";
  }
  const si = stichSieger(sp.stich.karten, spiel);
  const best = sp.stich.karten[si];
  const bestSpieler = sp.stich.spieler[si];
  const au = augenSumme(sp.stich.karten);
  const mit = au + augenSumme([karte]);
  if (schlaegt(karte, best, spiel)) return pos === 2 ? `Du gewinnst den Stich und bekommst ${mit} Augen.` : `Damit liegst du vorn. Im Stich sind dann ${mit} Augen.`;
  if (istPartei(sp, 0, bestSpieler) && bestSpieler !== 0) return augenSumme([karte]) >= 3 ? "Dein Partner liegt vorn. Gib ihm Augen dazu." : "Dein Partner liegt vorn. Hier genügt eine kleine Karte, die hohen brauchst du noch.";
  return augenSumme([karte]) >= 3 ? "Gib den Stich ab. Diese Karte fehlt dir später am wenigsten." : "Gib den Stich ab und verschenke dabei wenig Augen.";
}

/** Zeilen für die Rechnung am Spielende. */
export function rechnungZeilen(e, spiel) {
  const z = [];
  if (spiel.art === "null") {
    z.push([spielName(spiel, BLATT), String(e.wert)]);
    return z;
  }
  let st = e.spitzen.anzahl;
  z.push([`${e.spitzen.mit ? "Mit" : "Ohne"} ${e.spitzen.anzahl}`, String(st)]);
  z.push(["Spiel", String(++st)]);
  if (spiel.hand) z.push(["Hand", String(++st)]);
  const sw = e.schwarz || spiel.schwarzAngesagt;
  const sn = e.schneider || sw || spiel.schneiderAngesagt;
  if (sn) z.push(["Schneider", String(++st)]);
  if (spiel.schneiderAngesagt) z.push(["Schneider angesagt", String(++st)]);
  if (sw) z.push(["Schwarz", String(++st)]);
  if (spiel.schwarzAngesagt) z.push(["Schwarz angesagt", String(++st)]);
  if (spiel.ouvert) z.push(["Ouvert", String(++st)]);
  z.push([`${st} × Grundwert ${e.grund}`, String(st * e.grund)]);
  return z;
}

/**
 * Reicht das gewählte Spiel für den Reizwert? Gibt null zurück (reicht sicher) oder einen Warntext,
 * der genau sagt, was noch nötig wäre – Ansagen (Schneider/Schwarz) sind im sicheren Wert schon enthalten.
 */
export function ueberreizHinweis(spiel, kartenMitSkat, wert) {
  if (spiel.art === "null") return nullWert(spiel) >= wert ? null : `Null ist ${nullWert(spiel)} wert, gereizt sind ${wert}. Das reicht nicht – du wärst überreizt und hättest verloren.`;
  const spz = spitzen(kartenMitSkat, spiel).anzahl;
  const sicher = spielwert(spiel, { spitzenAnzahl: spz }).wert;
  if (sicher >= wert) return null;
  const mitSchneider = spielwert(spiel, { spitzenAnzahl: spz, schneider: true }).wert;
  const mitSchwarz = spielwert(spiel, { spitzenAnzahl: spz, schneider: true, schwarz: true }).wert;
  const kopf = `Vorsicht: ${spielName(spiel, BLATT)} ist ${sicher} wert, gereizt sind ${wert}.`;
  if (mitSchneider >= wert) return `${kopf} Das reicht nur, wenn du Schneider schaffst, also mindestens 90 Augen (dann ${mitSchneider}). Sonst bist du überreizt und hast verloren.`;
  if (mitSchwarz >= wert) return `${kopf} ${spiel.schneiderAngesagt ? "Der Schneider ist bei deiner Ansage schon eingerechnet und bringt keine Stufe mehr. " : "Schneider allein reicht nicht. "}Es reicht nur, wenn du Schwarz spielst, also alle 10 Stiche machst (dann ${mitSchwarz}). Sonst bist du überreizt und hast verloren – auch mit 100 Augen.`;
  return `${kopf} Das reicht nicht, auch mit Schneider oder Schwarz nicht. Du wärst überreizt, und ein überreiztes Spiel ist immer verloren.`;
}

const prozent = (p) => `${Math.round(p * 100)} %`;
const artName = (spiel) => spielName(spiel, BLATT).replace("-Spiel", "");
/** Urteil über einen Zug: Wie viel Siegchance hat er gegenüber der besten Karte gekostet? */
export function zugUrteil(eintrag) {
  if (!eintrag?.zuege || eintrag.zuege.length < 2) return null;
  const best = eintrag.zuege[0], mein = eintrag.zuege.find((z) => z.karte.id === eintrag.karte.id);
  if (!mein) return null;
  if (best.sieg - Math.min(...eintrag.zuege.map((z) => z.sieg)) <= 0.06) return null; // Wahl war ohne Einfluss
  const verlust = Math.max(0, best.sieg - mein.sieg);
  return { best, mein, verlust, note: verlust <= 0.06 ? "stark" : verlust <= 0.18 ? "ok" : "schwach" };
}

/** Lage im Stich und Faustregel dazu – steht hinter „Warum?“. */
function zugLehre(sp, hand, legal) {
  const st = sp.stich, art = sp.spiel.art;
  if (!st.karten.length) {
    if (art === "ramsch") return "Im Ramsch spielt jeder für sich, und wer die meisten Augen hat, verliert. Spiel <b>niedrige</b> Karten und vermeide Stiche.";
    if (sp.alleinspieler === 0) return art === "null" ? "Du darfst keinen Stich machen. Spiel deine <b>niedrigste</b> Karte aus einer sicheren Farbe." : "Faustregel als Alleinspieler: erst <b>Trumpf ziehen</b>, dann <b>Asse abholen</b>.";
    if (art === "null") return "Spiel Farben an, in denen der Alleinspieler hohe Karten haben könnte. Er muss darunter bleiben.";
    return `Dein Partner ist ${NAMEN[sp.alleinspieler === 1 ? 2 : 1]}. ${sp.alleinspieler === 1 ? "Der Alleinspieler sitzt direkt nach dir: Spiel eine <b>lange</b> Farbe." : "Der Alleinspieler sitzt hinter deinem Partner: Spiel eine <b>kurze</b> Farbe."}`;
  }
  const gef = bedienFarbe(st.karten[0], sp.spiel), gefText = gef === "trumpf" ? "Trumpf" : farbNameSkat(gef, BLATT);
  const si = stichSieger(st.karten, sp.spiel), bestSp = st.spieler[si];
  const hat = legal.length < hand.length || hand.some((k) => bedienFarbe(k, sp.spiel) === gef);
  const regel = hat ? `Du hast ${gefText}, also musst du <b>bedienen</b>.` : `Du hast ${gef === "trumpf" ? "keinen Trumpf" : `kein ${gefText}`} mehr: ${art === "null" || gef === "trumpf" ? "Du darfst jede Karte" : "Du darfst <b>stechen</b> oder"} <b>abwerfen</b>.`;
  const partner = bestSp !== 0 && istPartei(sp, 0, bestSp) ? (art !== "null" && st.karten.length === 2 ? " Das ist dein Partner, <b>Schmieren</b> lohnt sich meist." : " Das ist dein Partner.") : "";
  return `${NAMEN[bestSp]} liegt vorn mit ${kartenName(st.karten[si])}.${partner} ${regel}`;
}

export class SkatSpiel {
  /**
   * @param wurzel  Element, in das der Tisch gebaut wird
   * @param opts.einstellungen  { hilfe, staerke, ramsch, kontra, direkt }
   * @param opts.liste  bisherige Punkteliste (Array), wird fortgeschrieben
   * @param opts.aufAenderung  (liste) => void – wenn sich die Liste ändert
   * @param opts.zurueck, opts.menue  Pfeil und Menü in der Kopfzeile
   */
  constructor(wurzel, { einstellungen = STANDARD, liste = [], aufAenderung = () => {}, zurueck = () => {}, menue = () => {} } = {}) {
    this.wurzel = wurzel;
    this.e = { ...STANDARD, ...einstellungen };
    this.liste = liste;
    this.aufAenderung = aufAenderung;
    this.lebt = true;
    this._ende = null;
    this.sp = null;
    this.undo = null;
    this.imZug = false;
    this.neueAbzeichen = [];
    this.protokoll = []; // eigene Züge mit Bewertung, für den Rückblick
    this.bauen(zurueck, menue);
  }

  get voll() { return this.e.hilfe === "voll"; }
  get wenig() { return this.e.hilfe !== "keine"; }
  /** Für das Menü: Was geht gerade? */
  get kannZurueck() { return this.imZug && this.voll && !!this.undo; }
  get hatStiche() { return this.voll && this.tisch.dataset.phase === "spiel" && this.sp?.stiche.length > 0; }
  zugZurueck() { if (this.kannZurueck) this._ende?.({ typ: "zurueck" }); }
  /** Geänderte Einstellungen gelten sofort, ohne das Spiel neu zu beginnen. */
  setze(einstellungen) { this.e = { ...STANDARD, ...einstellungen }; if (this.imZug) this._ende?.({ typ: "neu" }); }

  stop() { this.lebt = false; popupZu(); document.querySelectorAll(".blatt-hintergrund").forEach((x) => x.remove()); if (this._ende) this._ende(null); }

  /* ---------------------------------------------------------------- Aufbau */
  bauen(zurueck, menue) {
    this.titelEl = h("b"); this.trumpfEl = h("i.trumpfzeichen"); this.unterEl = h("span");
    const kopf = h("header.tischkopf", {}, h("button.iconknopf", { type: "button", "aria-label": "Zurück", html: ICON.zurueck, onclick: zurueck }),
      h("div.titel", {}, h("div.titelzeile", {}, this.trumpfEl, this.titelEl), this.unterEl), h("button.iconknopf", { type: "button", "aria-label": "Menü", html: ICON.menue, onclick: menue }));
    // Band oben am Tisch: links Lena, rechts Max, dazwischen der Punktestand; darunter die zehn Stiche.
    this.personen = [null, 1, 2].map((p) => {
      if (!p) return null;
      const bild = h("span.pbild", { html: PORTRAET[p] }), rolle = h("small");
      return { el: h(`div.person.q${p}`, {}, bild, h("span.ptext", {}, h("b", { text: NAMEN[p] }), rolle)), bild, rolle };
    });
    this.punkteEl = h("div.punkte"); this.sticheEl = h("div.stichleiste", { role: "img" });
    this.standEl = h("div.stand", { hidden: true }, this.personen[1].el, this.punkteEl, this.personen[2].el, this.sticheEl);
    this.slots = [0, 1, 2].map((p) => {
      const karte = h("div.pkarte"), name = h("span.pname", { text: NAMEN[p] });
      return { el: h(`div.platz.p${p}`, {}, karte, name), karte, name };
    });
    this.stichEl = h("div.stich", {}, this.slots.map((s) => s.el));
    this.reizEl = h("div.reizstand");
    this.offenEl = h("div.offen");
    this.aktionenEl = h("div.aktionen");
    this.mitte = h("div.mitte", {}, this.reizEl, this.offenEl, this.stichEl, this.aktionenEl);
    this.statusEl = h("div.status", { "aria-live": "polite" }, h("p"), h("small"));
    this.tippEl = h("div.tippplatz", { "aria-live": "polite" });
    this.handEl = h("div.hand", { role: "group", "aria-label": "Deine Karten" });
    this.leisteEl = h("div.leiste");
    // Aufteilung ohne Überlagerung: Kopf, Stand, Mitte (rollt bei Bedarf in sich), Hinweis, Tipp, Hand, Knöpfe – alles untereinander.
    this.tisch = h("div.tisch", {}, kopf, this.standEl, this.mitte, this.statusEl, this.tippEl, this.handEl, this.leisteEl);
    this.wurzel.replaceChildren(this.tisch);
    this.phase("reizen");
  }

  /** Abschnitt des Spiels: "reizen" (bis zur Ansage), "spiel", "ende" – steuert, was auf dem Tisch Platz bekommt. */
  phase(name) { this.tisch.dataset.phase = name; if (name !== "reizen") this.reizEl.replaceChildren(); this.mitte.scrollTop = 0; }
  /** Die eine Hinweiszeile über der Hand, darunter bei Bedarf eine kleine Ergänzung. */
  status(text, klein = "") { this.statusEl.children[0].textContent = text; this.statusEl.children[1].textContent = klein; }

  /** Tipp-Karte über der Hand. haupt: { text, fn } – fehlt er, bleiben die Antwortknöpfe unten stehen. */
  tipp({ titel, text, mehr = null, haupt = null, zu = null }) {
    popupZu();
    const weg = () => { this.tippZu(); zu?.(); };
    const einzel = h("div.tippmehr", { hidden: true }, typeof mehr === "string" ? h("p", { html: mehr }) : mehr);
    begriffeVerlinken(einzel);
    const warum = mehr ? h("button.knopf", { type: "button", "aria-expanded": "false", text: "Warum?", onclick: () => { einzel.hidden = !einzel.hidden; warum.textContent = einzel.hidden ? "Warum?" : "Weniger"; warum.setAttribute("aria-expanded", String(!einzel.hidden)); } }) : null;
    this.tippEl.replaceChildren(h("div.tippkarte", {}, h("div.tippkopf", {}, h("span.kzeichen", { html: zeichen("tipp") }), h("b", { text: titel }), h("button.iconknopf", { type: "button", "aria-label": "Tipp schließen", html: ICON.x, onclick: weg })),
      h("p.tipptext", { text }), einzel, haupt || warum ? h("div.tippknoepfe", {}, haupt ? h("button.knopf.haupt", { type: "button", text: haupt.text, onclick: debounced(haupt.fn) }) : null, warum) : null));
    this.tisch.classList.toggle("tipp-statt-knopf", !!haupt);
  }
  tippZu() { popupZu(); this.tippEl.replaceChildren(); this.tisch.classList.remove("tipp-statt-knopf"); }
  /** „Tipp“-Knopf: rechnet erst beim Antippen und zeigt dann die Karte. */
  tippKnopf(fn) {
    const b = h("button.knopf", { type: "button", onclick: debounced(async () => { b.disabled = true; const t = await fn(); b.disabled = false; if (t && this.lebt && b.isConnected) this.tipp(t); }) }, h("span.kzeichen", { html: zeichen("tipp") }), "Tipp");
    return b;
  }

  /** Auf eine Eingabe warten; aufbau(ende) hängt Handler an. Bei stop() → null. */
  warte(aufbau, aufraeumen = () => {}) {
    return new Promise((resolve) => {
      let fertig = false;
      const ende = (w) => { if (fertig) return; fertig = true; this._ende = null; aufraeumen(); resolve(w); };
      this._ende = ende;
      if (!this.lebt) return ende(null);
      aufbau(ende);
    });
  }
  async pause(ms) { await sleep(ms); return this.lebt; }

  /* ---------------------------------------------------------------- Anzeige */
  rolle(p) { const r = this.sp.reizung; return p === r.vorhand ? "Vorhand" : p === r.mittelhand ? "Mittelhand" : "Hinterhand"; }
  zeichneKopf() {
    const sp = this.sp, a = sp.alleinspieler;
    let titel, unter;
    if (!sp.spiel) {
      titel = a == null ? "Reizen" : "Spiel ansagen";
      unter = a == null ? `${sp.geber === 0 ? "Du gibst" : `${NAMEN[sp.geber]} gibt`}, du bist ${this.rolle(0)}` : `Gereizt bis ${sp.reizwert ?? sp.reizung.wert}`;
    } else if (sp.spiel.art === "ramsch") { titel = "Ramsch"; unter = "Jeder für sich, wenig Augen gewinnen"; }
    else { titel = artName(sp.spiel); unter = `${a === 0 ? "Du spielst" : `${NAMEN[a]} spielt`} allein, gereizt bis ${sp.reizwert}${sp.kontra ? (sp.re ? ", Kontra und Re" : ", Kontra") : ""}`; }
    this.titelEl.textContent = titel; this.unterEl.textContent = unter;
    // Trumpfzeichen neben dem Titel: springt bei der Ansage kurz auf
    const art = sp.spiel?.art, id = !art || art === "ramsch" ? "" : art === "farbe" ? sp.spiel.trumpf : art;
    if (this.trumpfEl.dataset.id !== id) {
      this.trumpfEl.dataset.id = id;
      this.trumpfEl.replaceChildren(...(id ? [h(`span.wz.${id}`, art === "farbe" ? { html: farbForm(id) } : { text: art === "grand" ? "G" : "0" })] : []));
      if (id) hupf(this.trumpfEl);
    }
  }
  /** Seite eines Spielers aus deiner Sicht: "wir", "die" (Gegner) – im Ramsch ist jeder andere Gegner. */
  seite(p) { return istPartei(this.sp, 0, p) ? "wir" : "die"; }
  /** Gesichter nach einem Stich – nur aus dem, was alle am Tisch sehen, nie aus den verdeckten Karten. */
  mienen(sieger, augen) {
    const { spiel, alleinspieler: a } = this.sp;
    return [0, 1, 2].map((p) => {
      if (spiel.art === "ramsch") return p === sieger && augen >= 10 ? "traurig" : "";
      if (spiel.art === "null") return sieger !== a ? "" : p === a ? "traurig" : "froh";
      return istPartei(this.sp, p, sieger) ? "froh" : augen >= 10 ? "traurig" : "";
    });
  }
  zeichneStand() {
    const sp = this.sp, a = sp.alleinspieler, art = sp.spiel?.art;
    this.standEl.hidden = !sp.spiel;
    if (!sp.spiel) return;
    for (const p of [1, 2]) {
      const x = this.personen[p], s = this.seite(p);
      x.el.className = `person q${p} ${s}${p === a ? " allein" : ""}${sp.amZug === p && !sp.fertig && !this.zeigtStich ? " denkt" : ""}${this.miene?.[p] ? ` ${this.miene[p]}` : ""}`;
      if (p === a && !x.krone) { x.krone = h("i.krone", { html: zeichen("krone") }); x.bild.append(x.krone); hupf(x.krone); }
      else if (p !== a && x.krone) { x.krone.remove(); x.krone = null; }
      x.rolle.textContent = art === "ramsch" ? (this.wenig ? `${sp.augen[p]} Augen` : "Gegner") : p === a ? "spielt allein" : s === "wir" ? "Partner" : "Gegner";
    }
    // Punktestand: deine Seite links, die andere rechts
    const seite = (cls, wert, text) => [cls, wert, text];
    let w = [];
    if (this.wenig) {
      if (art === "ramsch") w = [seite("wir", sp.augen[0], "Du")];
      else if (art === "null") w = [seite(this.seite(a), sp.stichZahl[a], a === 0 ? "deine Stiche" : `Stiche ${NAMEN[a]}`)];
      else if (a === 0) w = [seite("wir", sp.augen[0], "Du"), seite("die", sp.augen[1] + sp.augen[2], "Gegner")];
      else { const partner = a === 1 ? 2 : 1; w = [seite("wir", sp.augen[0] + sp.augen[partner], "Ihr"), seite("die", sp.augen[a], NAMEN[a])]; }
    }
    const alt = [...this.punkteEl.querySelectorAll("b")].map((b) => b.textContent);
    this.punkteEl.replaceChildren(...w.map(([c, z, t]) => h(`span.${c}`, {}, h("b", { text: String(z) }), h("small", { text: t }))));
    this.punkteEl.querySelectorAll("b").forEach((b, i) => { if (alt.length === w.length && alt[i] !== b.textContent) hupf(b); });
    // Zehn Stiche als kleine Striche: gewonnen, verloren, läuft gerade
    const nr = sp.stiche.length;
    this.sticheEl.replaceChildren(...Array.from({ length: 10 }, (_, i) => h(`i${i < nr ? `.${this.seite(sp.stiche[i].sieger)}` : i === nr ? ".jetzt" : ""}`)));
    this.sticheEl.setAttribute("aria-label", `Stich ${Math.min(10, nr + (this.zeigtStich ? 0 : 1))} von 10`);
  }
  /** Reizen: wer sitzt wo, und was hat jeder zuletzt gesagt. */
  zeichneReizstand(dran = null) {
    this.reizEl.replaceChildren(...[1, 0, 2].map((p) => h(`div${p === dran ? ".dran" : ""}${this.worte[p] === "Passe" ? ".passe" : this.worte[p] ? "" : ".leer-wort"}`, {}, h("i.pbild", { html: PORTRAET[p] }), h("span", { text: NAMEN[p] }), h("b", { text: this.worte[p] || "–" }), h("small", { text: this.rolle(p) }))));
  }
  zeichneSlots(karten = this.sp.stich.karten, spieler = this.sp.stich.spieler, neuId = null) {
    this.slots.forEach((s, p) => {
      const idx = spieler.indexOf(p);
      if (idx >= 0) {
        const el = karteElement(karten[idx]);
        s.karte.replaceChildren(el);
        if (karten[idx].id === neuId) flieg(el, this.von, { wenden: p !== 0 });
      } else s.karte.replaceChildren(h("div.leer"));
      s.el.classList.toggle("dran", this.sp.amZug === p && !this.sp.fertig);
      if (p === 0) s.name.replaceChildren(...(this.sp.spiel && this.sp.alleinspieler === 0 ? [h("span.kzeichen", { html: zeichen("krone") })] : []), NAMEN[0]);
      s.name.className = `pname ${this.sp.spiel ? this.seite(p) : ""}`;
    });
  }
  zeichne(neuId = null) {
    const sp = this.sp;
    this.zeichneKopf(); this.zeichneStand();
    this.zeichneSlots(undefined, undefined, neuId);
    const offen = sp.spiel?.ouvert && sp.alleinspieler > 0;
    this.offenEl.replaceChildren(...(offen ? [h("small", { text: `Offene Karten von ${NAMEN[sp.alleinspieler]}` }), h("div.kartenreihe.mini", {}, sortiereSkatHand(sp.haende[sp.alleinspieler], sp.spiel).map((x) => karteElement(x)))] : []));
  }

  /** Kartengedächtnis: alle 32 Karten, gespielte sind durchgestrichen, deine hinterlegt. */
  zeigeGespielt() {
    const sp = this.sp, weg = new Set([...sp.stiche.flatMap((s) => s.karten), ...sp.stich.karten].map((k) => k.id)), mein = new Set(sp.haende[0].map((k) => k.id));
    const ohneBuben = sp.spiel.art !== "null", alle = neuesDeck(BLATT);
    const reihe = (ks, f) => h("div.kreihe", {}, h(`span.kf${f ? "." + f.id : ""}`, f ? { html: farbForm(f.id) } : { text: "Buben" }), ks.sort((a, b) => kartenStaerke(b, sp.spiel) - kartenStaerke(a, sp.spiel)).map((k) => {
      const zustand = weg.has(k.id) ? ", gespielt" : mein.has(k.id) ? ", auf deiner Hand" : "";
      return h(`span.kwert.${k.farbe}${weg.has(k.id) ? ".weg" : ""}${mein.has(k.id) ? ".mein" : ""}`, { role: "img", "aria-label": `${kartenName(k)}${zustand}` }, f ? k.wert : farbSymbol(FARBEN_UI[k.farbIndex]));
    }));
    blatt("Gespielte Karten", (zu) => [h("div.kgitter", {}, ohneBuben ? reihe(alle.filter(istBube)) : null, FARBEN_UI.map((f) => reihe(alle.filter((k) => k.farbe === f.id && !(ohneBuben && istBube(k))), f))),
      h("p.klegende", {}, h("span.kwert.mein", { text: "A" }), "auf deiner Hand", h("span.kwert.weg", { text: "A" }), "gespielt"),
      h("button.knopf.haupt.breit", { type: "button", text: "Schließen", onclick: zu })]);
  }

  handAnzeige() { return sortiereSkatHand(this.sp.haende[0], this.sp.spiel); }

  /** Eigene Hand zeichnen: flach überlappend, erlaubte Karten hell, gewählte leicht angehoben. */
  zeigeHand(hand, { geben = false, spielbar = null, gewaehlt = new Set(), tippIds = new Set(), onTap = null } = {}) {
    const alt = new Map([...this.handEl.querySelectorAll(".karte")].map((e) => [e.dataset.id, e.getBoundingClientRect()]));
    this.handEl.hidden = hand.length === 0;
    this.handEl.classList.toggle("viele", hand.length > 10);
    this.handEl.replaceChildren(...hand.map((k) => {
      const el = karteElement(k, { tag: onTap ? "button" : "div" });
      el.dataset.id = k.id;
      if (onTap) { el.type = "button"; el.onclick = debounced(() => onTap(k)); el.setAttribute("aria-pressed", String(gewaehlt.has(k.id))); }
      if (spielbar) el.classList.add(spielbar(k) ? "spielbar" : "unspielbar");
      if (gewaehlt.has(k.id)) el.classList.add("gewaehlt");
      if (tippIds.has(k.id)) el.classList.add("tipp");
      return h("div.slot", {}, el);
    }));
    const neu = [...this.handEl.querySelectorAll(".karte")];
    if (geben) teileAus(neu); else gleite(neu, alt);
  }

  /** Inhalt im mittleren Bereich (Spielwahl, Abrechnung, Rückblick). */
  aktionen(...teile) { this.aktionenEl.replaceChildren(...teile.filter(Boolean)); this.tisch.classList.toggle("mit-inhalt", teile.length > 0); this.mitte.scrollTop = 0; }
  /** Feste Knopfzeile unter der Hand, immer mit dem Daumen erreichbar. */
  leiste(...knoepfe) { this.leisteEl.replaceChildren(...knoepfe.filter(Boolean)); }

  /**
   * Frage mit Antworten. optionen: [{id, text, haupt, name}]. Kurze Antworten stehen unter der Hand, die Frage in der Hinweiszeile;
   * mit liste: true stehen Frage und lange Antworten in der Mitte.
   */
  frage(text, optionen, { tipp = null, liste = false, klein = "" } = {}) {
    return this.warte((ende) => {
      const knopf = (o) => h(`button.knopf${o.haupt ? ".haupt" : ""}`, { type: "button", text: o.text, "aria-label": o.name ?? null, onclick: debounced(() => ende(o.id)) });
      if (liste) { this.status(""); this.aktionen(h("div.fragenblock", {}, h("p.frage", { text }), h("div.auswahl", {}, optionen.map(knopf)))); }
      else { this.status(text, klein); this.leiste(...optionen.map(knopf), tipp && this.voll ? this.tippKnopf(tipp) : null); }
    }, () => { this.aktionen(); this.leiste(); this.tippZu(); });
  }

  /* ---------------------------------------------------------------- Reizen */
  async reizen() {
    const sp = this.sp;
    this.limits = [];
    let blattwert = null;
    const antwort = (f, ja) => { merkeGebot(sp, f, ja); reizAntwort(sp.reizung, ja); };
    while (reizFrage(sp.reizung)) {
      const f = reizFrage(sp.reizung), wert = f.wert ?? 18;
      this.zeichneKopf();
      this.zeichneReizstand(f.spieler);
      this.zeigeHand(this.handAnzeige());
      if (f.spieler === 0) {
        const tipp = async () => {
          blattwert ??= await denke("blatt", { sp, i: 0 });
          const lim = blattwert.limit, kand = blattwert.chancen[0], name = artName(kand.spiel);
          const rolle = f.art === "hoeren" ? "Mit „Ja“ hältst du den Wert, mit „Passe“ steigst du aus." : f.art === "sagen" ? `Du sagst ${NAMEN[sp.reizung.hoerer]} Werte an oder passt.` : "Beide haben gepasst. Du darfst mit 18 selbst spielen.";
          const mehr = `Du bist <b>${this.rolle(0)}</b>. ${rolle} ${lim ? `Dein Blatt trägt bis etwa ${lim}. Höher zu reizen lohnt sich nicht, denn verloren zählt doppelt.` : "Verloren zählt doppelt, passen kostet nichts."}`;
          return wert <= lim ? { titel: `Mitreizen bis ${lim}`, text: `Am sichersten ist ${name} mit etwa ${prozent(kand.p)} Siegchance.`, mehr }
            : { titel: "Passen", text: lim ? `Dein Blatt trägt nur bis etwa ${lim}.` : `Dein Blatt ist zu schwach: höchstens ${prozent(kand.p)} Siegchance mit ${name}.`, mehr };
        };
        const [text, ja] = f.art === "sagen" ? [`Sagst du ${wert}?`, `${wert} sagen`] : f.art === "hoeren" ? [`${NAMEN[sp.reizung.sager]} sagt ${wert}. Hältst du?`, `Ja, ${wert}`] : ["Beide haben gepasst. Spielst du für 18?", "Ja, spielen"];
        const a = await this.frage(text, [{ id: "ja", text: ja, haupt: true }, { id: "passe", text: "Passe" }], { tipp });
        if (!a) return false;
        antwort(f, a === "ja");
        this.worte[0] = a === "ja" ? (f.art === "hoeren" ? "Ja" : String(wert)) : "Passe";
        this.zeichneReizstand();
        this.status(a === "ja" ? (f.art === "hoeren" ? "Du hältst." : `Du sagst ${wert}.`) : "Du passt.");
        if (a === "ja") klang.reiz();
        if (!(await this.pause(600))) return false;
      } else {
        this.status(`${NAMEN[f.spieler]} überlegt …`);
        const [limit] = await Promise.all([this.limits[f.spieler] ?? denke("limit", { sp, i: f.spieler, stufe: this.e.staerke }), sleep(denkpause(Math.random, 700))]);
        if (!this.lebt) return false;
        this.limits[f.spieler] = limit;
        const ja = f.wert != null && f.wert <= limit, name = NAMEN[f.spieler];
        antwort(f, ja);
        this.worte[f.spieler] = !ja ? "Passe" : f.art === "hoeren" ? "Ja" : String(wert);
        this.zeichneReizstand();
        this.status(!ja ? `${name} passt.` : f.art === "hoeren" ? `${name} hält ${wert}.` : f.art === "vorhand" ? `${name} spielt für 18.` : `${name} sagt ${wert}.`);
        if (ja) klang.reiz();
        if (!(await this.pause(1000))) return false;
      }
    }
    return true;
  }

  /* ---------------------------------------------------------------- Mensch ist Alleinspieler */
  waehleZwei(hand, tippFn) {
    let gew = [], tippIds = new Set();
    return this.warte((ende) => {
      const los = h("button.knopf.haupt", { type: "button", text: "Drücken", disabled: true, onclick: debounced(() => { if (gew.length === 2) ende(gew); }) });
      const render = () => {
        los.disabled = gew.length !== 2;
        this.status("Lege zwei Karten weg.", gew.length ? `Gewählt: ${gew.map(kartenName).join(" und ")}` : "Sie zählen am Ende für dich.");
        this.zeigeHand(hand, { gewaehlt: new Set(gew.map((g) => g.id)), tippIds, onTap: (k) => {
          this.tippZu(); tippIds = new Set();
          if (gew.some((g) => g.id === k.id)) gew = gew.filter((g) => g.id !== k.id); else { gew.push(k); if (gew.length > 2) gew.shift(); }
          render();
        } });
      };
      this.leiste(los, this.voll ? this.tippKnopf(async () => {
        const d = await tippFn();
        if (!this.lebt || !los.isConnected) return null;
        gew = hand.filter((k) => d.druecken.some((x) => x.id === k.id)); tippIds = new Set(gew.map((x) => x.id)); render();
        return { titel: `${gew.map(kartenName).join(" und ")} drücken`, text: d.reicht ? `Dann ${artName(d.spiel)} spielen. Das gewinnt in etwa ${prozent(d.p)} der Fälle.` : `Dann ${artName(d.spiel)} spielen. Du hast hoch gereizt: Kein Spiel erreicht den Wert sicher.`,
          mehr: "<b>Drücken</b>: Lege Karten weg, die sonst verloren gehen, etwa eine <b>blanke</b> Zehn. Trümpfe und Asse behältst du. Das Gedrückte zählt am Ende für dich.",
          haupt: { text: "Drücken", fn: () => ende(gew) }, zu: () => { tippIds = new Set(); render(); } };
      }) : null);
      render();
    }, () => { this.leiste(); this.tippZu(); });
  }

  async menschAnsage(wert) {
    const sp = this.sp;
    const kartenMitSkat = [...sp.urHaende[0], ...sp.urSkat];
    this.titelEl.textContent = "Spiel ansagen"; this.unterEl.textContent = `Gereizt bis ${wert}`;
    const a = await this.frage("Du spielst allein. Nimmst du den Skat auf?", [{ id: "skat", text: "Skat aufnehmen", haupt: true }, { id: "hand", text: "Hand", name: "Hand spielen, ohne Skat" }],
      { tipp: async () => ({ titel: "Skat aufnehmen", text: "Das ist fast immer richtig.", mehr: "Du nimmst die zwei Karten auf und legst dann zwei beliebige wieder weg. Beim <b>Hand</b>-Spiel bleibt der Skat liegen, und dein Spiel ist eine Stufe mehr wert. Das lohnt sich nur mit einem sehr guten Blatt." }) });
    if (!a) return false;
    const hand = a === "hand";
    if (!hand) {
      const skatKarten = [...sp.skat];
      nimmSkat(sp, 0);
      this.reizEl.replaceChildren();
      this.aktionen(h("div.skatzeige", {}, h("div", {}, skatKarten.map((x) => karteElement(x))), h("small", { text: "Diese Karten lagen im Skat" })));
      decktAuf([...this.aktionenEl.querySelectorAll(".skatzeige .karte")]);
      this.status("Du nimmst den Skat auf.");
      this.zeigeHand(sortiereSkatHand(sp.haende[0], null));
      if (!(await this.pause(1000))) return false;
      const zwei = await this.waehleZwei(sortiereSkatHand(sp.haende[0], null), () => denke("druecken", { hand12: sp.haende[0], wert, vorhand: sp.vorhand === 0 }));
      if (!zwei) return false;
      druecke(sp, 0, zwei);
      this.aktionen();
    }
    this.reizEl.replaceChildren();
    this.zeigeHand(sortiereSkatHand(sp.haende[0], null));

    while (this.lebt) {
      let daten = null;
      if (this.wenig) {
        this.status("Einen Moment …");
        const p = await denke("chancen", { hand: sp.haende[0], skatAugen: hand ? 8 : augenSumme(sp.skat), vorhand: sp.vorhand === 0, spiele: SPIELE });
        if (!this.lebt) return false;
        daten = new Map(SPIELE.map((c, i) => {
          const s = neuesSpielObjekt(c.art, { ...c, hand });
          const spz = spitzen(hand ? sp.haende[0] : kartenMitSkat, s); // Beim Handspiel bleibt der Skat geheim
          const w = s.art === "null" ? nullWert(s) : spielwert(s, { spitzenAnzahl: spz.anzahl }).wert;
          const max = s.art === "null" ? nullWert({ ...s, ouvert: true }) : spielwert(s, { spitzenAnzahl: spz.anzahl, schneider: true }).wert;
          return [c.art === "farbe" ? c.trumpf : c.art, { w, p: p[i], spz: s.art === "null" ? "ohne Trumpf" : `${spz.mit ? "mit" : "ohne"} ${spz.anzahl}`, lage: w >= wert ? "reicht" : max >= wert && (!hand || s.art === "null") ? "knapp" : "nein" }];
        }));
      }
      const art = await this.spielwahl(daten, wert, hand);
      if (!art) return false;
      let spiel = art === "grand" || art === "null" ? neuesSpielObjekt(art, { hand }) : neuesSpielObjekt("farbe", { trumpf: art, hand });
      if (art === "null") {
        const zu = nullWert({ hand }), auf = nullWert({ hand, ouvert: true }), muss = zu < wert && auf >= wert;
        const wahl = [{ id: "nein", text: "Nein, verdeckt", haupt: !muss }, { id: "ja", text: "Ja, offen (ouvert)", haupt: muss }];
        const o = await this.frage(`Null offen spielen? Dann sehen alle deine Karten, und das Spiel zählt ${auf} statt ${zu}.${muss ? ` Verdeckt reicht es nicht für ${wert}.` : ""}`, muss ? wahl.reverse() : wahl, { liste: true });
        if (!o) return false;
        if (o === "ja") spiel = neuesSpielObjekt("null", { hand, ouvert: true });
      } else if (hand) {
        const o = await this.frage("Möchtest du etwas ansagen? Jede Ansage bringt eine Stufe mehr. Schaffst du sie nicht, ist das Spiel verloren.", [
          { id: "nichts", text: "Nichts ansagen, 61 Augen reichen", haupt: true }, { id: "schneider", text: "Schneider: mindestens 90 Augen" },
          { id: "schwarz", text: "Schwarz: alle zehn Stiche" }, { id: "ouvert", text: "Ouvert: offen und alle zehn Stiche" }], { liste: true });
        if (!o) return false;
        spiel = neuesSpielObjekt(spiel.art, { ...spiel, schneiderAngesagt: o === "schneider", schwarzAngesagt: o === "schwarz", ouvert: o === "ouvert" });
      }
      const warnung = ueberreizHinweis(spiel, kartenMitSkat, wert);
      if (warnung) {
        const w = await this.frage(warnung, [{ id: "anders", text: "Anderes Spiel wählen", haupt: true }, { id: "trotzdem", text: "Trotzdem spielen" }], { liste: true });
        if (!w) return false;
        if (w === "anders") continue;
      }
      sageAn(sp, 0, wert, spiel);
      this.phase("spiel"); this.zeichne(); this.zeigeHand(this.handAnzeige());
      this.status(`Du spielst ${artName(sp.spiel)}.`, "Lena und Max spielen zusammen gegen dich.");
      return this.pause(1500);
    }
    return false;
  }

  /** Tabelle der sechs Spiele mit Wert und Siegchance; Antippen wählt. */
  spielwahl(daten, wert, hand) {
    return this.warte((ende) => {
      const zeile = (id, name) => {
        const d = daten?.get(id);
        const lage = !d ? "" : d.lage === "reicht" ? prozent(d.p) : d.lage === "knapp" ? (id === "null" ? "nur offen" : "nur mit Schneider") : "zu niedrig";
        return h(`button.wahlzeile${d ? "." + d.lage : ""}`, { type: "button", "data-spiel": id, onclick: debounced(() => ende(id)) },
          h(`span.wz.${id}`, ["grand", "null"].includes(id) ? { text: id === "grand" ? "G" : "0" } : { html: farbForm(id) }), h("b", { text: name }), d ? h("span.wwert", { text: String(d.w), title: d.spz }) : null, d ? h("span.wchance", { text: lage }) : null);
      };
      this.status("Was spielst du?", this.wenig ? `Dein Spiel muss mindestens ${wert} wert sein.${hand ? " Der Skat kann den Wert noch ändern." : ""}` : "");
      this.aktionen(h("div.wahltafel", {}, daten ? h("div.wahlkopf", { "aria-hidden": "true" }, h("span", { text: "Spiel" }), h("span", { text: "Wert" }), h("span", { text: "Siegchance" })) : null, h("div.wahlzeilen", {}, FARBEN_UI.map((f) => zeile(f.id, f.name)), zeile("grand", "Grand"), zeile("null", "Null"))));
    }, () => { this.aktionen(); });
  }

  /* ---------------------------------------------------------------- Kontra */
  async kontraRunde() {
    const sp = this.sp;
    if (!this.e.kontra || sp.spiel.art === "ramsch" || sp.spiel.art === "null") return true;
    const a = sp.alleinspieler;
    for (let p = 0; p < 3; p++) {
      if (p === a || sp.kontra) continue;
      if (p === 0) {
        const x = await this.frage(`${NAMEN[a]} spielt ${artName(sp.spiel)}. Sagst du Kontra?`, [{ id: "nein", text: "Kein Kontra", haupt: true }, { id: "kontra", text: "Kontra" }], { klein: "Dann zählt das Spiel doppelt." });
        if (!x) return false;
        sp.kontra = x === "kontra";
      } else if (await denke("kontra", { sp, i: p, stufe: this.e.staerke })) {
        sp.kontra = true;
        this.status(`${NAMEN[p]} sagt Kontra.`, "Das Spiel zählt doppelt.");
        if (!(await this.pause(1500))) return false;
      }
    }
    if (sp.kontra) {
      if (a === 0) {
        const x = await this.frage("Kontra. Sagst du Re?", [{ id: "nein", text: "Kein Re", haupt: true }, { id: "re", text: "Re" }], { klein: "Dann zählt es noch einmal doppelt." });
        if (!x) return false;
        sp.re = x === "re";
      } else if (await denke("re", { sp, i: a, stufe: this.e.staerke })) {
        sp.re = true;
        this.status(`${NAMEN[a]} sagt Re.`, "Das Spiel zählt vierfach.");
        if (!(await this.pause(1500))) return false;
      }
    }
    return true;
  }

  /* ---------------------------------------------------------------- Kartenspiel */
  async menschZug() {
    const sp = this.sp;
    let gewaehlt = null, meldung = null;
    // Während du überlegst, bewertet der Computer im Hintergrund deine Karten: für den Tipp und den Rückblick danach.
    const bewertung = sp.spiel.art === "ramsch" || gueltigeKarten(sp, 0).length < 2 ? null : denke("zuege", { sp: structuredClone(sp), i: 0 }).catch(() => null);
    const hand = this.handAnzeige(), legal = gueltigeKarten(sp, 0), istLegal = (k) => legal.some((x) => x.id === k.id);
    const gef = sp.stich.karten.length ? bedienFarbe(sp.stich.karten[0], sp.spiel) : null;
    const gefText = gef == null ? "" : gef === "trumpf" ? "Trumpf" : farbNameSkat(gef, BLATT);
    const hatGef = gef != null && hand.some((k) => bedienFarbe(k, sp.spiel) === gef);
    const auftrag = gef == null ? "Du bist dran. Spiel eine Karte aus." : !this.wenig ? "Du bist dran." : hatGef ? `Du bist dran. Bediene ${gefText}.`
      : `Du hast ${gef === "trumpf" ? "keinen" : "kein"} ${gefText}. ${sp.spiel.art === "null" || gef === "trumpf" ? "Wirf eine Karte ab." : "Stich oder wirf ab."}`;
    while (this.lebt) {
      this.zeichne();
      this.status(meldung?.[0] ?? auftrag, meldung?.[1] ?? (!sp.stiche.length && !this.e.direkt ? "Zweimal antippen spielt die Karte." : ""));
      meldung = null;
      const wahl = await this.warte((ende) => {
        this.imZug = true;
        const spiele = () => { if (gewaehlt) ende({ typ: "spielen", karte: gewaehlt }); };
        const zeige = (tippIds) => this.zeigeHand(hand, {
          spielbar: this.wenig ? istLegal : null, gewaehlt: new Set(gewaehlt ? [gewaehlt.id] : []), tippIds,
          onTap: (k) => ende(!istLegal(k) ? { typ: "illegal", karte: k } : this.e.direkt || gewaehlt?.id === k.id ? { typ: "spielen", karte: k } : { typ: "waehlen", karte: k }),
        });
        const knopf = gewaehlt ? h("button.knopf.haupt", { type: "button", text: "Karte spielen", "aria-label": `${kartenName(gewaehlt)} spielen`, onclick: debounced(spiele) }) : null;
        this.leiste(knopf, this.voll ? this.tippKnopf(async () => {
          const r = (await bewertung) ?? (await denke("zuege", { sp, i: 0 }));
          if (!this.lebt || !this.imZug) return null;
          gewaehlt = r.karte; zeige(new Set([r.karte.id]));
          const mehr = h("div", {}, h("p", { html: zugLehre(sp, hand, legal) }));
          if (r.zuege?.length > 1) mehr.append(h("small", { text: "Siegchance deiner Seite" }), this.chancenListe(r.zuege.slice(0, 3)));
          return { titel: `${kartenName(r.karte)} spielen`, text: tippGrund(sp, r.karte), mehr, haupt: { text: "Karte spielen", fn: spiele }, zu: () => ende({ typ: "neu" }) };
        }) : null);
        zeige(new Set());
      }, () => { this.imZug = false; this.leiste(); this.tippZu(); });
      if (!wahl) return false;
      if (wahl.typ === "neu") { gewaehlt = null; continue; }
      if (wahl.typ === "waehlen") { gewaehlt = wahl.karte; continue; }
      if (wahl.typ === "zurueck") {
        this.sp = structuredClone(this.undo);
        this.undo = null;
        this.protokoll.length = 10 - this.sp.haende[0].length;
        return "zurueck";
      }
      if (wahl.typ === "illegal") {
        const bube = sp.spiel.art !== "null" && istBube(wahl.karte);
        meldung = [`${kartenName(wahl.karte)} geht nicht.`, gef === "trumpf" ? `Du hast noch Trumpf und musst ihn zugeben.${sp.spiel.art !== "null" ? " Auch Buben sind Trumpf." : ""}` : `Du hast noch ${gefText} und musst bedienen.${bube ? " Der Bube zählt als Trumpf." : ""}`];
        gewaehlt = null;
        continue;
      }
      // spielen
      this.undo = this.voll ? structuredClone(sp) : null;
      const eintrag = { stich: sp.stiche.length, karte: wahl.karte, zuege: null };
      this.protokoll[10 - sp.haende[0].length] = eintrag;
      bewertung?.then((r) => { eintrag.zuege = r?.zuege?.map(({ karte, sieg }) => ({ karte, sieg })) ?? null; });
      this.status("");
      return this.nachKarte(0, wahl.karte);
    }
    return false;
  }

  /** Siegchance je Karte als kleine Balken. */
  chancenListe(zuege, meinId = null) {
    return h("div.chancen", {}, zuege.map((z) => h(`div.chance${z.karte.id === meinId ? ".mein" : ""}`, {}, h("span", { text: kartenName(z.karte) }), h("span.cbalken", {}, h("i", { style: { width: `${Math.round(z.sieg * 100)}%` } })), h("b", { text: prozent(z.sieg) }))));
  }

  async nachKarte(p, karte) {
    const sp = this.sp;
    this.von = (p === 0 ? this.handEl.querySelector(`[data-id="${karte.id}"]`) : this.personen[p].bild)?.getBoundingClientRect();
    const r = spieleKarte(sp, p, karte);
    if (!r.ok) throw new Error("Skat: ungültiger Zug " + r.grund);
    this.sichere("spiel"); // auch wer jetzt neu lädt, hat die Karte gespielt
    this.zeigeHand(this.handAnzeige());
    klang.karte();
    if (!r.stichFertig) {
      this.zeichne(karte.id);
      if (p !== 0) this.status(`${NAMEN[p]} spielt ${kartenName(karte)}.`);
      return this.pause(p === 0 ? 350 : 800);
    }
    const st = sp.stiche.at(-1), au = augenSumme(st.karten);
    this.zeigtStich = true;
    this.miene = this.mienen(st.sieger, au);
    this.zeichne();
    this.zeichneSlots(st.karten, st.spieler, karte.id);
    this.slots.forEach((s, q) => { s.el.classList.remove("dran"); s.el.classList.toggle("sieger", q === st.sieger); });
    this.stichEl.classList.add("fertig");
    this.status(`${st.sieger === 0 ? "Du bekommst" : `${NAMEN[st.sieger]} bekommt`} den Stich: ${au} Augen.`, this.voll ? stichErklaerung(st, sp.spiel) : "");
    klang.stich(istPartei(sp, 0, st.sieger));
    const ok = await this.pause(this.voll ? 2200 : 1300);
    sammle(this.slots.map((s) => s.karte.firstChild).filter((e) => e.classList.contains("karte")), (st.sieger === 0 ? this.punkteEl : this.personen[st.sieger].bild).getBoundingClientRect());
    this.stichEl.classList.add("weg");
    await this.pause(380);
    this.stichEl.classList.remove("fertig", "weg");
    this.slots.forEach((s) => s.el.classList.remove("sieger"));
    this.zeigtStich = false;
    this.miene = null;
    this.zeichneSlots();
    this.status("");
    return ok;
  }

  /* ---------------------------------------------------------------- Ein Spiel */
  /** Laufendes Spiel im Browser merken, damit es nach Schließen/Neuladen weitergeht. */
  sichere(phase) { speicher.schreib("laufend", { v: 1, phase, sp: this.sp, protokoll: this.protokoll }); }

  /**
   * Ein ganzes Spiel. gesichert = gemerkter Stand von vorhin: Phase "spiel" geht genau an der Stelle weiter,
   * Phase "reizen" beginnt mit denselben Karten noch einmal beim Reizen.
   */
  async einSpiel(geber, gesichert = null, karten = null) {
    this.zeigtStich = false;
    if (gesichert?.phase === "spiel") {
      this.sp = gesichert.sp;
      this.protokoll = gesichert.protokoll ?? [];
      this.undo = null;
      this.phase("spiel");
      this.zeichne();
      this.zeigeHand(this.handAnzeige());
      this.status("Dein Spiel geht weiter.");
      if (!(await this.pause(900))) return null;
    } else {
      const r = await this.vorspiel(geber, gesichert, karten);
      if (r !== true) return r;
    }
    return this.stiche();
  }

  /** Geben, Reizen, Ansage. Gibt true zurück (es wird gespielt), { eingepasst } oder null (abgebrochen). */
  async vorspiel(geber, gesichert, karten) {
    this.sp = gesichert?.sp ?? neuesSkatSpiel({ geber, blatt: BLATT, karten });
    const sp = this.sp;
    if (karten) sp.uebung = true; // gleiche Karten noch einmal: zählt nicht für die Liste
    sp.gebote = null;
    if (gesichert) sp.reizung = neuesSkatSpiel({ geber: sp.geber }).reizung;
    this.protokoll = [];
    this.worte = ["", "", ""];
    if (!gesichert) this.sichere("reizen");
    this.undo = null;
    this.phase("reizen");
    this.zeichne();
    this.zeichneReizstand();
    this.zeigeHand(this.handAnzeige(), { geben: true });
    if (sp.haende[0].filter(istBube).length === 4) { const a = verleihe("der-alte"); if (a) this.neueAbzeichen.push(a); }
    this.status(sp.uebung ? "Gleiche Karten, neuer Versuch." : gesichert ? "Weiter mit deinen Karten." : "Die Karten sind verteilt.", sp.uebung ? "Dieses Spiel zählt nicht für die Liste." : "");
    if (!(await this.pause(1200))) return null;

    if (!(await this.reizen())) return null;
    const rz = reizErgebnis(sp.reizung);
    if (rz.alleGepasst) {
      if (!this.e.ramsch) {
        this.status("Alle haben gepasst.", "Es wird neu gegeben.");
        if (!(await this.pause(1800))) return null;
        return { eingepasst: true };
      }
      this.status("Alle haben gepasst: Ramsch.", "Wer die meisten Augen bekommt, verliert. Nur die Buben sind Trumpf.");
      if (!(await this.pause(2600))) return null;
      starteRamsch(sp);
    } else {
      const a = rz.alleinspieler;
      if (a === 0) {
        if (!(await this.menschAnsage(rz.wert))) return null;
      } else {
        this.status(`${NAMEN[a]} spielt allein, gereizt bis ${rz.wert}.`);
        if (!(await this.pause(1200))) return null;
        const d = await denke("ansage", { sp, i: a, wert: rz.wert, stufe: this.e.staerke });
        if (!this.lebt) return null;
        if (d.hand) sageAn(sp, a, rz.wert, d.hand);
        else {
          nimmSkat(sp, a);
          druecke(sp, a, d.druecken);
          sageAn(sp, a, rz.wert, d.spiel);
        }
        const trumpf = sp.spiel.art === "null" ? `Es gibt keinen Trumpf. ${NAMEN[a]} darf keinen Stich machen.` : sp.spiel.art === "grand" ? "Trumpf sind nur die vier Buben." : `Trumpf sind die Buben und alle ${farbNameSkat(sp.spiel.trumpf, BLATT)}-Karten.`;
        this.phase("spiel"); this.zeichne(); this.zeigeHand(this.handAnzeige());
        this.status(`${NAMEN[a]} spielt ${artName(sp.spiel)}.`, this.voll ? `Du spielst mit ${NAMEN[a === 1 ? 2 : 1]}. ${trumpf}` : "");
        if (!(await this.pause(this.voll ? 3000 : 1600))) return null;
      }
      if (!(await this.kontraRunde())) return null;
    }
    return true;
  }

  /** Die zehn Stiche bis zur Abrechnung. Vor jedem Zug wird der Stand gemerkt. */
  async stiche() {
    this.undo = null;
    this.phase("spiel");
    while (!this.sp.fertig) {
      if (!this.lebt) return null;
      this.sichere("spiel");
      const p = this.sp.amZug;
      this.zeichne();
      if (p === 0) {
        const r = await this.menschZug();
        if (!r) return null;
      } else {
        this.zeigeHand(this.handAnzeige());
        this.status(`${NAMEN[p]} überlegt …`);
        const [karte] = await Promise.all([denke("karte", { sp: this.sp, i: p, stufe: this.e.staerke, zeitMs: this.e.staerke >= 4 ? 900 : 500 }), sleep(denkpause(Math.random, this.voll ? 850 : 650))]);
        if (!this.lebt) return null;
        if (!(await this.nachKarte(p, karte))) return null;
      }
    }
    this.undo = null;
    this.zeigtStich = true;
    this.zeichne();
    this.zeigeHand([]);
    return this.abrechnung();
  }

  /* ---------------------------------------------------------------- Abrechnung */
  async abrechnung() {
    const sp = this.sp;
    const e = spielErgebnis(sp);
    const box = h("div.box.abrechnung");
    this.miene = [0, 1, 2].map((p) => (e.ramsch ? (e.durchmarsch != null ? p === e.durchmarsch : !e.verlierer.includes(p)) : e.gewonnen === (p === e.alleinspieler)) ? "froh" : "traurig");
    this.zeichneStand();
    const dreier = (titel, w) => h("div.dreier", {}, h("small", { text: titel }), NAMEN.map((n, i) => h("span", {}, n, h("b", { text: String(w[i]).replace("-", "−") }))));
    let eintrag;
    if (e.ramsch) {
      let text;
      if (e.durchmarsch != null) text = `Durchmarsch: ${NAMEN[e.durchmarsch]} hat alle Stiche: +${e.punkte[e.durchmarsch]}.`;
      else text = `${e.verlierer.map((q) => NAMEN[q]).join(" und ")} ${e.verlierer.length > 1 ? "haben" : e.verlierer[0] === 0 ? "hast" : "hat"} die meisten Augen (${Math.max(...e.augen)}) und ${e.verlierer.length > 1 ? "bekommen" : e.verlierer[0] === 0 ? "bekommst" : "bekommt"} sie als Minuspunkte.`;
      box.append(h("h2", { text: "Ramsch" }), h("p", { text }), dreier("Augen", e.augen));
      eintrag = { spiel: "Ramsch", alleinspieler: null, punkte: e.punkte, gewonnen: null };
    } else {
      const a = e.alleinspieler;
      const wer = a === 0 ? "Du" : NAMEN[a];
      const verb = e.gewonnen ? (a === 0 ? "gewinnst" : "gewinnt") : (a === 0 ? "verlierst" : "verliert");
      const detail = sp.spiel.art === "null" ? (e.gewonnen ? "ohne einen Stich" : "") : `mit ${e.augenAllein} Augen`;
      const titel = `${wer} ${verb} ${artName(sp.spiel)}${sp.spiel.ouvert && sp.spiel.art !== "null" ? " (= Schwarz angesagt)" : ""} ${detail}`.replace(/\s+/g, " ").trim();
      box.append(h("div.ergebniskopf", {}, h(`span.kachel${e.gewonnen === (a === 0) ? ".voll" : ""}`, { html: zeichen(e.gewonnen === (a === 0) ? "pokal" : "erstes-spiel") }), h("h2", { text: titel })));
      const marken = [];
      if (e.ueberreizt) marken.push("überreizt");
      if (sp.spiel.art !== "null") { if (e.schwarz) marken.push("schwarz"); else if (e.schneider) marken.push("Schneider"); }
      box.append(h(`p.ergebnis.${e.gewonnen ? "gewonnen" : "verloren"}`, {}, h("b", { text: `${e.listenwert > 0 ? "+" : "−"}${Math.abs(e.listenwert)}` }), h("span", {}, `Punkte für ${wer === "Du" ? "dich" : wer}${marken.length ? `, ${marken.join(", ")}` : ""}`)));
      if (sp.spiel.art !== "null") box.append(h("p.leise", { text: `${a === 0 ? "Du hast" : `${wer} hat`} ${e.augenAllein} Augen, davon ${augenSumme(sp.skat)} aus dem Skat (${sp.skat.map(kartenName).join(", ")}). Die Gegenspieler haben ${120 - e.augenAllein}.` }));
      // Rechnung
      const r = h("div.rechnung");
      for (const [l, w] of rechnungZeilen(e, sp.spiel)) r.append(h("span", { text: l }), h("span.rechts", { text: w }));
      if (e.ueberreizt) {
        r.append(h("span", { text: `Überreizt (${sp.reizwert}): nächstes Vielfaches von ${e.grund}` }), h("span.rechts", { text: String(e.wert) }));
      }
      r.append(h("span.summe", { text: e.gewonnen ? "Gewonnen: Spielwert" : "Verloren: Spielwert × 2" }), h("span.summe.rechts", { text: `${e.gewonnen ? "+" : "−"}${e.gewonnen ? e.wert : 2 * e.wert}` }));
      if (sp.kontra) r.append(h("span", { text: sp.re ? "Kontra und Re: × 4" : "Kontra: × 2" }), h("span.rechts", { text: String(e.listenwert) }));
      box.append(r);
      // Warum verloren, obwohl die Augen reichen? Das muss jeder verstehen.
      if (!e.gewonnen && sp.spiel.art !== "null" && e.augenAllein >= 61) {
        const ich = a === 0;
        const W = ich ? "Du" : NAMEN[a], hattest = ich ? "hattest" : "hatte", hast = ich ? "hast" : "hat", dein = ich ? "dein" : (a === 1 ? "ihr" : "sein"), du = ich ? "du" : NAMEN[a];
        let warum;
        if (e.ueberreizt) {
          const sp2 = e.spitzen;
          warum = `${W} ${hattest} ${e.augenAllein} Augen – das würde reichen. <b>Aber ${du} ${hast} bis ${sp.reizwert} gereizt</b>, und ${dein} Spiel ist nur <b>${e.grund * e.stufen}</b> wert (${sp2.mit ? "mit" : "ohne"} ${sp2.anzahl}, Spiel ${sp2.anzahl + 1}${e.stufen > sp2.anzahl + 1 ? `, dazu ${e.stufen - sp2.anzahl - 1} Stufe${e.stufen - sp2.anzahl - 1 > 1 ? "n" : ""} für Hand/Schneider` : ""} = ${e.stufen} × ${e.grund}). Mehr reizen, als das Spiel wert ist, heißt <b>überreizt</b> – und überreizt ist immer verloren, egal wie viele Augen.${sp.spiel.schneiderAngesagt && e.schneider ? ` ${ich ? "Dein" : "Sein"} Schneider (${e.augenAllein} Augen) war durch die Ansage schon eingerechnet und bringt keine zusätzliche Stufe – nur Schwarz (alle 10 Stiche) hätte noch eine gebracht.` : ""} Es zählt dann das nächste Vielfache von ${e.grund} über dem Reizwert: ${e.wert}, doppelt als Minus.`;
        } else if (sp.spiel.schwarzAngesagt) {
          warum = `${W} ${hattest} ${e.augenAllein} Augen – das würde reichen. <b>Aber ${du} ${hast} ${sp.spiel.ouvert ? "Ouvert gespielt, und Ouvert zählt automatisch als Schwarz angesagt" : "Schwarz angesagt"}:</b> ${ich ? "du hättest" : "er hätte"} <b>alle 10 Stiche</b> machen müssen, es waren aber nur ${e.sticheAllein}. Eine Ansage, die nicht klappt, verliert das Spiel.`;
        } else if (sp.spiel.schneiderAngesagt) {
          warum = `${W} ${hattest} ${e.augenAllein} Augen. <b>Aber ${du} ${hast} Schneider angesagt</b> – dafür braucht man mindestens <b>90 Augen</b>. Eine Ansage, die nicht klappt, verliert das Spiel.`;
        }
        if (warum) box.append(h("div.absatz", {}, h("h3", { text: "Warum verloren?" }), h("p", { html: warum })));
      }
      if (this.wenig) {
        let lehre = "";
        if (a === 0) {
          if (e.ueberreizt) lehre = "Zähle vor dem Reizen die Spitzen und rechne Grundwert × (Spitzen + 1). Nur bis zu diesem Wert reizen – Schneider nie einplanen.";
          else if (sp.spiel.schwarzAngesagt || sp.spiel.schneiderAngesagt) lehre = "Ansagen (Schneider, Schwarz, Ouvert) nur mit einem Blatt, das wirklich nichts abgibt. Für den Anfang: nichts ansagen.";
          else if (!e.gewonnen && e.augenAllein >= 50) lehre = "Knapp verloren. Prüfe: Hättest du anders drücken können, damit mehr Augen bei dir landen?";
          else if (!e.gewonnen) lehre = "Das Blatt war wohl zu schwach für ein Alleinspiel. Passen kostet nichts, ein verlorenes Spiel zählt doppelt.";
          else if (e.schneider) lehre = "Schneider bringt eine Stufe extra.";
          else lehre = "Mit 61 Augen ist das Spiel sicher gewonnen.";
        } else {
          lehre = e.gewonnen ? `${NAMEN[a]} hat gewonnen. Als Gegenspieler zählen eure Augen zusammen – ihr habt ${120 - e.augenAllein} geholt, 60 wären nötig gewesen.` : `Gut verteidigt. Zusammen mit ${NAMEN[a === 1 ? 2 : 1]} hast du ${120 - e.augenAllein} Augen geholt.`;
        }
        box.append(h("p", { text: lehre }));
      }
      eintrag = { spiel: `${spielName(sp.spiel, BLATT)}${sp.kontra ? (sp.re ? ", Kontra, Re" : ", Kontra") : ""}${e.ueberreizt ? " (überreizt)" : ""}`, alleinspieler: a, punkte: e.punkte, gewonnen: e.gewonnen, reizwert: sp.reizwert };
    }
    eintrag.stufe = this.e.staerke;
    eintrag.art = sp.spiel.art;
    // Zuggüte: wie viele der eigenen Entscheidungen waren stark?
    await Promise.race([denke("chancen", { hand: [], spiele: [], skatAugen: 0 }), sleep(1500)]); // letzte Bewertung abwarten
    if (!this.lebt) return null;
    const urteile = this.protokoll.map(zugUrteil).filter(Boolean);
    const schwach = urteile.filter((u) => u.note === "schwach").length, stark = urteile.filter((u) => u.note === "stark").length;
    if (urteile.length) {
      eintrag.zuege = [stark, urteile.length];
      box.append(h("div.absatz", {}, h("h3", { text: `${stark} von ${urteile.length} entscheidenden Zügen waren stark` }), h("p.leise", { text: schwach ? `${schwach === 1 ? "Ein Zug hat" : `${schwach} Züge haben`} deutlich Siegchance gekostet. Der Rückblick zeigt, wo.` : "Kein schwacher Zug dabei." })));
    }
    if (sp.uebung) {
      speicher.schreib("laufend", null);
      box.append(h("p.leise", { text: "Übungsspiel mit gleichen Karten. Es zählt nicht für Liste und Rang." }));
    } else {
      eintrag.nr = this.liste.length + 1;
      eintrag.datum = new Date().toISOString().slice(0, 10);
      this.liste.push(eintrag);
      this.aufAenderung(this.liste);
      // Spiel ist gewertet: gemerkten Stand löschen und den nächsten Geber festhalten (sonst zählte es nach Neuladen doppelt).
      speicher.schreib("laufend", null);
      speicher.schreib("geber", (sp.geber + 1) % 3);
      // Erfahrung und Abzeichen
      const spiele = zaehle("spiele");
      let xp = 20, freude = false;
      const neu = [];
      const merk = (id) => { const a = verleihe(id); if (a) neu.push(a); };
      merk("erstes-spiel");
      if (urteile.length >= 4 && !schwach && e.gewonnen === (e.alleinspieler === 0)) merk("fehlerfrei");
      if (this.e.staerke >= 4 && e.alleinspieler === 0 && e.gewonnen) merk("meister");
      if (spiele >= 20) merk("stammgast");
      if (!e.ramsch) {
        const a = e.alleinspieler;
        if (a === 0 && e.gewonnen) {
          xp += e.wert; freude = true;
          merk("erster-sieg");
          if (e.schneider && sp.spiel.art !== "null") merk("schneider");
          if (sp.spiel.art === "grand") merk("grand");
          if (sp.spiel.art === "null") merk("null");
          if (sp.spiel.hand) merk("hand");
        } else if (a !== 0 && !e.gewonnen) {
          xp += 30; freude = true;
          if (zaehle("verteidigt") >= 5) merk("verteidiger");
        }
      }
      if (freude) klang.sieg(); else klang.niederlage();
      const erg = gibXp(xp, "Spiel");
      neu.push(...this.neueAbzeichen); this.neueAbzeichen = [];
      if (erg.aufgestiegen || neu.length) klang.abzeichen();
      box.append(h("p.leise", { text: [`+${xp + neu.length * 50} Erfahrung`, erg.aufgestiegen ? `neuer Rang: ${erg.aufgestiegen.name}` : "", neu.length ? `neues Abzeichen: ${neu.map((x) => x.name).join(", ")}` : ""].filter(Boolean).join(", ") }));
      const summe = [0, 0, 0];
      for (const z of this.liste) z.punkte.forEach((x, i) => (summe[i] += x));
      box.append(dreier(`Punkteliste nach ${this.liste.length} Spiel${this.liste.length > 1 ? "en" : ""}`, summe));
    }

    this.status("");
    this.phase("ende");
    let erste = true;
    while (this.lebt) {
      const wahl = await this.warte((ende) => {
        this.aktionen(box);
        if (erste) { erscheine(box, 24); const z = box.querySelector(".ergebnis b"); if (z) zaehleHoch(z, e.listenwert); }
        erste = false;
        this.leiste(h("button.knopf.haupt", { type: "button", text: "Nächstes Spiel", onclick: debounced(() => ende("weiter")) }),
          h("button.knopf", { type: "button", text: "Rückblick", onclick: debounced(() => ende("rueckblick")) }),
          h("button.knopf", { type: "button", text: "Nochmal", "aria-label": "Gleiche Karten noch einmal spielen", onclick: debounced(() => ende("nochmal")) }));
      }, () => { this.aktionen(); this.leiste(); });
      if (!wahl) return null;
      if (wahl === "weiter") return eintrag;
      if (wahl === "nochmal") return { nochmal: [...sp.urHaende.flat(), ...sp.urSkat] };
      if (!(await this.rueckblick())) return null;
    }
    return null;
  }

  /* ---------------------------------------------------------------- Rückblick: Stich für Stich mit offenen Karten */
  async rueckblick() {
    const sp = this.sp, a = sp.alleinspieler;
    const klein = (ks) => h("div.kartenreihe.mini", {}, sortiereSkatHand(ks, sp.spiel).map((k) => karteElement(k)));
    const perfekt = denke("perfekt", { sp }).catch(() => null);
    let nr = 0;
    const seiten = sp.stiche.length;
    while (this.lebt) {
      const box = h("div.box.rueckblick");
      if (nr === 0) {
        box.append(h("h2", { text: "So lagen die Karten" }));
        for (const p of [0, 1, 2]) box.append(h("div.rhand", {}, h("b", { text: `${NAMEN[p]}${p === a ? " (Alleinspieler)" : ""}` }), klein([...sp.haende[p], ...sp.stiche.flatMap((s) => s.karten.filter((_, j) => s.spieler[j] === p))])));
        box.append(h("div.rhand", {}, h("b", { text: sp.spiel.art === "ramsch" || !sp.skatAufgenommen ? "Skat" : "Gedrückt" }), klein(sp.skat)));
        const soll = h("p.leise", { text: a == null ? "" : "Rechne aus, was möglich war …" });
        box.append(soll);
        perfekt.then((w) => { soll.textContent = w == null ? "" : sp.spiel.art === "null" ? (w ? "Bei bestem Spiel aller wäre der Null zu gewinnen gewesen." : "Bei bestem Spiel aller war der Null nicht zu gewinnen.") : `Mit offenen Karten und bestem Spiel aller hätte ${a === 0 ? "dein Alleinspiel" : NAMEN[a]} ${w} Augen gebracht (gespielt: ${sp.augen[a]}).`; });
      } else {
        const st = sp.stiche[nr - 1], vorher = sp.stiche.slice(0, nr - 1);
        const bis = sp.stiche.slice(0, nr).filter((s) => s.sieger === a).reduce((x, s) => x + augenSumme(s.karten), 0);
        box.append(h("h2", { text: `Stich ${nr} von ${seiten}` }),
          h("div.rstich", {}, st.karten.map((k, j) => h(`div${st.spieler[j] === st.sieger ? ".sieger" : ""}`, {}, karteElement(k), h("span", { text: NAMEN[st.spieler[j]] })))),
          h("p.leise", { text: `${st.sieger === 0 ? "Du bekommst" : `${NAMEN[st.sieger]} bekommt`} ${augenSumme(st.karten)} Augen.${a == null || sp.spiel.art === "null" ? "" : ` ${a === 0 ? "Du hast" : `${NAMEN[a]} hat`} danach ${bis} Augen${sp.skatAufgenommen ? ` und ${augenSumme(sp.skat)} im Gedrückten` : ""}.`}` }));
        const u = zugUrteil(this.protokoll[nr - 1]);
        if (u) {
          const text = u.note === "stark" ? "Starker Zug." : u.mein.karte.id === u.best.karte.id ? "Beste Karte." : `${u.note === "ok" ? "Ordentlich, besser war" : "Hier war besser:"} ${kartenName(u.best.karte)}.`;
          box.append(h("div.absatz", {}, h("h3", { text: `Dein Zug: ${kartenName(u.mein.karte)}` }), h("p", { text }), this.chancenListe([...new Set([u.best, u.mein, ...this.protokoll[nr - 1].zuege])].slice(0, 4).sort((x, y) => y.sieg - x.sieg), u.mein.karte.id),
            h("small", { text: "Siegchance deiner Seite, gerechnet nur mit dem, was du in diesem Moment wissen konntest." })));
        } else if (this.protokoll[nr - 1]) box.append(h("p.leise", { text: this.protokoll[nr - 1].zuege ? "Hier war deine Kartenwahl fast ohne Einfluss auf Sieg oder Niederlage." : "Hier hattest du keine Wahl." }));
        const rest = (p) => [...sp.haende[p], ...sp.stiche.slice(vorher.length).flatMap((s) => s.karten.filter((_, j) => s.spieler[j] === p))];
        for (const p of [0, 1, 2]) box.append(h("div.rhand", {}, h("b", { text: `${NAMEN[p]} vor dem Stich` }), klein(rest(p))));
      }
      const w = await this.warte((ende) => {
        this.aktionen(box);
        this.leiste(h("button.knopf", { type: "button", html: ICON.zurueck, "aria-label": "Stich zurück", disabled: nr === 0, onclick: () => ende("vor") }),
          h("button.knopf.haupt", { type: "button", text: nr === seiten ? "Zur Abrechnung" : nr === 0 ? "Stich für Stich" : "Nächster Stich", onclick: () => ende(nr === seiten ? "ende" : "nach") }),
          nr === seiten ? null : h("button.knopf", { type: "button", text: "Fertig", onclick: () => ende("ende") }));
      }, () => { this.aktionen(); this.leiste(); });
      if (!w) return false;
      if (w === "ende") return true;
      nr += w === "nach" ? 1 : -1;
    }
    return false;
  }

  /* ---------------------------------------------------------------- Ablauf */
  async start() {
    let geber = speicher.lies("geber", Math.floor(Math.random() * 3));
    let gesichert = speicher.lies("laufend", null);
    const brauchbar = gesichert && gesichert.v === 1 && Array.isArray(gesichert.sp?.haende) && gesichert.sp.haende.length === 3 && !gesichert.sp.fertig && (gesichert.phase === "reizen" || (gesichert.phase === "spiel" && gesichert.sp.spiel));
    if (brauchbar) geber = gesichert.sp.geber; else gesichert = null;
    let karten = null;
    while (this.lebt) {
      const r = await this.einSpiel(geber, gesichert, karten);
      gesichert = null; karten = null;
      if (!r || !this.lebt) return;
      speicher.schreib("laufend", null);
      if (r.nochmal) { karten = r.nochmal; continue; }
      geber = (geber + 1) % 3;
      speicher.schreib("geber", geber);
    }
  }
}
