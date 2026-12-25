// Skat gegen zwei Computer (Lena und Max) mit Lernhilfe. Regeln: skatregeln.js, Computer: skatki.js.
import { h, sleep, debounced, toast, speicher } from "./ui.js";
import { karteElement, kartenName, BLAETTER, farbSymbol } from "./deck.js";
import { denkpause } from "./engine.js";
import {
  neuesSkatSpiel, reizFrage, reizAntwort, reizErgebnis, nimmSkat, druecke, sageAn, starteRamsch,
  spieleKarte, gueltigeKarten, spielErgebnis, sortiereSkatHand, spielName, farbNameSkat, neuesSpielObjekt,
  spitzen, spielwert, nullWert, istBube, augenSumme, bedienFarbe, istTrumpf, schlaegt, stichSieger, kartenStaerke, reizwerte,
} from "./skatregeln.js";
import { merkeGebot } from "./meister.js";
import { SPIELE } from "./blatt.js";
import { denke } from "./denker.js";
import { klang, konfetti, gibXp, zaehle, verleihe, gesicht, sprechblase, spruch, medaille } from "./spass.js";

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
  if (spiel.art === "null") return allein ? "Im Null immer möglichst klein bleiben." : "Zwing den Alleinspieler, hoch zu gehen.";
  if (pos === 0) {
    if (istTrumpf(karte, spiel)) return allein ? "Trumpf ziehen: Die Gegner müssen Trumpf zugeben und werden ihre Trümpfe los." : "Trumpf ausspielen – hier passt es.";
    if (karte.rang === 7) return "Ass abholen: Es ist die höchste Karte der Farbe und bringt 11 Augen.";
    return augenSumme([karte]) >= 3 ? "Diese Farbe jetzt anspielen: Später bringt dir die Karte weniger." : "Kleine Karte ausspielen – kostet nichts und lässt die anderen zuerst Farbe zeigen.";
  }
  const si = stichSieger(sp.stich.karten, spiel);
  const best = sp.stich.karten[si];
  const bestSpieler = sp.stich.spieler[si];
  const au = augenSumme(sp.stich.karten);
  if (schlaegt(karte, best, spiel)) return `Gewinnt den Stich${au ? ` (${au} Augen liegen schon drin)` : ""}.`;
  if (istPartei(sp, 0, bestSpieler) && bestSpieler !== 0) return augenSumme([karte]) >= 3 ? "Schmieren: Dein Partner liegt vorn – gib ihm Augen dazu." : "Dein Partner liegt vorn. Hier genügt eine kleine Karte, die hohen brauchst du noch.";
  return augenSumme([karte]) >= 3 ? "Den Stich abgeben: Diese Karte tut dir im weiteren Spiel am wenigsten weh." : "Den Stich abgeben und dabei möglichst wenig Augen verschenken.";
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

const prozent = (p) => `${Math.round(p * 100)} %`;
/** Urteil über einen Zug: Wie viel Siegchance hat er gegenüber der besten Karte gekostet? */
export function zugUrteil(eintrag) {
  if (!eintrag?.zuege || eintrag.zuege.length < 2) return null;
  const best = eintrag.zuege[0], mein = eintrag.zuege.find((z) => z.karte.id === eintrag.karte.id);
  if (!mein) return null;
  if (best.sieg - Math.min(...eintrag.zuege.map((z) => z.sieg)) <= 0.06) return null; // Wahl war ohne Einfluss
  const verlust = Math.max(0, best.sieg - mein.sieg);
  return { best, mein, verlust, note: verlust <= 0.06 ? "stark" : verlust <= 0.18 ? "ok" : "schwach" };
}

export class SkatSpiel {
  /**
   * @param wurzel  Element, in das der Tisch gebaut wird
   * @param opts.einstellungen  { hilfe, staerke, ramsch, kontra, direkt }
   * @param opts.liste  bisherige Punkteliste (Array), wird fortgeschrieben
   * @param opts.aufAenderung  (liste) => void – wenn sich die Liste ändert
   */
  constructor(wurzel, { einstellungen = STANDARD, liste = [], aufAenderung = () => {} } = {}) {
    this.wurzel = wurzel;
    this.e = { ...STANDARD, ...einstellungen };
    this.liste = liste;
    this.aufAenderung = aufAenderung;
    this.lebt = true;
    this._ende = null;
    this.sp = null;
    this.undo = null;
    this.reizDran = null;
    this.neueAbzeichen = [];
    this.protokoll = []; // eigene Züge mit Bewertung, für den Rückblick
    this.bauen();
  }

  get voll() { return this.e.hilfe === "voll"; }
  get wenig() { return this.e.hilfe !== "keine"; }

  stop() { this.lebt = false; if (this._ende) this._ende(null); }

  /* ---------------------------------------------------------------- Aufbau */
  bauen() {
    this.gegner = [1, 2].map((p) => {
      const name = h("span.gname", { text: NAMEN[p] });
      const rolle = h("span.rolle");
      const info = h("span.ginfo");
      const kopf = gesicht(NAMEN[p], "neutral");
      const faecher = h("div.gfaecher", { "aria-hidden": "true" });
      const el = h(`div.gegner${p === 2 ? ".rechts" : ""}`, {}, kopf, h("div.gtext", {}, h("div.gkopf", {}, name, rolle), info), faecher);
      return { el, rolle, info, kopf, faecher, laune: "neutral" };
    });
    this.statusEl = h("p.status", { "aria-live": "polite" });
    this.augenEl = h("p.status.klein");
    this.slots = [0, 1, 2].map((p) => {
      const karte = h("div.pkarte");
      const name = h("span.pname", { text: NAMEN[p] });
      return { el: h(`div.platz.p${p}`, {}, karte, name), karte, name };
    });
    this.mitteInfo = h("p.spielinfo");
    this.stapelEl = h("div.skatstapel", { "aria-label": "Der Skat liegt verdeckt" }, karteElement(null), karteElement(null), h("span", { text: "Skat" }));
    this.stichEl = h("div.stich", {}, this.slots.map((s) => s.el));
    this.reizEl = h("div.reizleiste");
    this.hilfeEl = h("div.lernhilfe");
    this.gespieltEl = h("div.gespielt");
    this.offenEl = h("div.offen");
    this.handInfo = h("div.hand-info");
    this.handEl = h("div.hand", { role: "group", "aria-label": "Deine Karten" });
    this.aktionenEl = h("div.aktionen");
    this.leisteEl = h("div.leiste");
    // Aufteilung ohne Überlagerung: oben Gegner + Ansage + Status (fest), in der Mitte ein Bereich, der bei Bedarf
    // in sich rollt (Stich, Fragen, Lernhilfe), unten Knopfleiste und Hand (fest). Nichts liegt übereinander.
    this.mitte = h("div.mitte", {}, this.stapelEl, this.reizEl, this.stichEl, this.augenEl, this.offenEl, this.aktionenEl, this.hilfeEl, this.gespieltEl);
    this.mehrEl = h("button.mehr", { type: "button", hidden: true, "aria-label": "Weiter nach unten", text: "▾ weiter unten steht noch mehr", onclick: () => this.mitte.scrollBy({ top: this.mitte.clientHeight * 0.8, behavior: "smooth" }) });
    this.tisch = h("div.tisch", {}, h("div.gegnerreihe", {}, this.gegner.map((g) => g.el)), this.mitteInfo, this.statusEl,
      h("div.mitte-rahmen", {}, this.mitte, this.mehrEl), this.leisteEl, (this.handBereich = h("div.hand-bereich", {}, this.handInfo, this.handEl)));
    this.wurzel.replaceChildren(this.tisch);
    const pruef = () => { this.mehrEl.hidden = !(this.mitte.scrollHeight - this.mitte.scrollTop - this.mitte.clientHeight > 12); };
    this.mitte.addEventListener("scroll", pruef, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(pruef).observe(this.mitte);
    new MutationObserver(pruef).observe(this.mitte, { childList: true, subtree: true, characterData: true });
    this.phase("reizen");
  }

  /** Abschnitt des Spiels: "reizen" (bis zur Ansage), "spiel", "ende" – steuert, was auf dem Tisch Platz bekommt. */
  phase(name) { this.tisch.dataset.phase = name; if (name !== "reizen") this.reizEl.replaceChildren(); this.stichEl.classList.remove("skat"); this.nachOben(); }
  nachOben() { this.mitte.scrollTop = 0; }

  status(text) { this.statusEl.textContent = text; }
  /** Gesichtsausdruck eines Gegners ändern. */
  laune(p, laune) {
    const g = this.gegner[p - 1]; if (!g || g.laune === laune) return;
    const neu = gesicht(NAMEN[p], laune); g.kopf.replaceWith(neu); g.kopf = neu; g.laune = laune;
  }
  /** Reizleiter: gesagte Werte, der nächste und (mit Lernhilfe) wie weit das eigene Blatt trägt. */
  zeichneReizleiste(naechster = null, limit = null) {
    const alle = reizwerte(), wert = this.sp.reizung.wert, i = Math.max(0, alle.indexOf(naechster ?? wert));
    const von = Math.max(0, Math.min(i - 2, alle.length - 7));
    this.reizEl.replaceChildren(...alle.slice(von, von + 7).map((w) => h(`span.rw${w <= wert ? ".gesagt" : ""}${w === naechster ? ".dran" : ""}${limit != null && w <= limit ? ".traegt" : ""}`, { text: String(w) })));
    if (limit != null) this.reizEl.append(h("small", { text: limit ? `Grün unterstrichen: bis ${limit} trägt dein Blatt` : "Dein Blatt trägt keinen Reizwert" }));
  }
  sagt(p, text, opts) { if (p > 0) sprechblase(this.gegner[p - 1].el, text, opts); }
  hilfe(inhalt) {
    if (!inhalt) { this.hilfeEl.replaceChildren(); return; }
    if (typeof inhalt === "string") this.hilfeEl.innerHTML = inhalt;
    else this.hilfeEl.replaceChildren(inhalt);
    this.nachOben();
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
  rolle(p) {
    const sp = this.sp;
    if (!sp) return "";
    if (sp.spiel?.art === "ramsch") return "";
    if (sp.alleinspieler == null) {
      if (sp.reizung && !sp.reizung.ende) return p === sp.reizung.vorhand ? "Vorhand" : p === sp.reizung.mittelhand ? "Mittelhand" : "Hinterhand";
      return p === sp.geber ? "gibt" : "";
    }
    return p === sp.alleinspieler ? "Alleinspieler" : "Gegenspieler";
  }
  augenText() {
    const sp = this.sp;
    if (!sp?.spiel || !this.wenig) return "";
    if (sp.spiel.art === "ramsch") return `Deine Augen: ${sp.augen[0]} · Lena ${sp.augen[1]} · Max ${sp.augen[2]}`;
    if (sp.spiel.art === "null") return sp.alleinspieler === 0 ? "Null: Du darfst keinen Stich machen." : `${NAMEN[sp.alleinspieler]} darf keinen Stich machen.`;
    const a = sp.alleinspieler;
    const eigen = a === 0 ? sp.augen[0] : sp.augen[0] + sp.augen[a === 1 ? 2 : 1];
    const fremd = a === 0 ? sp.augen[1] + sp.augen[2] : sp.augen[a];
    const ziel = a === 0 ? 61 : 60;
    return `Deine Seite: ${eigen} von ${ziel} Augen · Gegenseite: ${fremd}`;
  }
  zeichneSlots(karten = this.sp.stich.karten, spieler = this.sp.stich.spieler, neuId = null) {
    this.slots.forEach((s, p) => {
      const idx = spieler.indexOf(p);
      if (idx >= 0) {
        const el = karteElement(karten[idx]);
        if (karten[idx].id === neuId) el.classList.add("flieg");
        s.karte.replaceChildren(el);
      } else s.karte.replaceChildren(h("div.leer"));
      s.el.classList.toggle("amzug", this.sp.amZug === p && !this.sp.fertig);
      s.name.textContent = p === 0 ? "Du" : NAMEN[p];
    });
  }
  zeichne(neuId = null) {
    const sp = this.sp;
    [1, 2].forEach((p) => {
      const g = this.gegner[p - 1];
      g.el.classList.toggle("aktiv", sp.amZug === p || this.reizDran === p);
      g.rolle.textContent = this.rolle(p);
      g.rolle.hidden = !g.rolle.textContent;
      g.info.textContent = sp.stichZahl[p] ? `${sp.stichZahl[p]} Stich${sp.stichZahl[p] > 1 ? "e" : ""}` : `${sp.haende[p].length} Karten`;
      const n = sp.haende[p].length;
      if (g.faecher.childElementCount !== n) g.faecher.replaceChildren(...Array.from({ length: n }, (_, i) => { const r = h("i"); r.style.setProperty("--d", `${(i - (n - 1) / 2) * 7}deg`); return r; }));
    });
    const teile = [];
    if (sp.spiel) {
      teile.push(sp.spiel.art === "ramsch" ? "Ramsch" : `${sp.alleinspieler === 0 ? "Du spielst" : `${NAMEN[sp.alleinspieler]} spielt`} ${spielName(sp.spiel, BLATT)}`);
      if (sp.reizwert) teile.push(`gereizt bis ${sp.reizwert}`);
      if (sp.kontra) teile.push(sp.re ? "Kontra und Re" : "Kontra");
    } else if (sp.reizung.wert) teile.push(`gereizt bis ${sp.reizung.wert}`);
    this.mitteInfo.textContent = teile.join(" · ");
    this.mitteInfo.hidden = !teile.length;
    this.augenEl.textContent = this.augenText();
    this.zeichneSlots(undefined, undefined, neuId);
    // Gespielte Karten (nur volle Hilfe)
    if (this.voll && sp.stiche.length && sp.spiel) {
      const alle = sp.stiche.flatMap((s) => s.karten);
      const zeilen = [];
      const buben = alle.filter(istBube);
      if (sp.spiel.art !== "null" && buben.length) zeilen.push(h("span.gzeile", {}, h("b", { text: "Buben:" }), buben.map((b) => farbNameSkat(b.farbe, BLATT)).join(", ")));
      for (const f of FARBEN_UI) {
        const ks = alle.filter((x) => x.farbe === f.id && (sp.spiel.art === "null" || !istBube(x))).sort((a, b) => kartenStaerke(b, sp.spiel) - kartenStaerke(a, sp.spiel));
        if (ks.length) zeilen.push(h(`span.gzeile.${f.css}`, {}, farbSymbol(f), h("b", { text: `${f.name}:` }), ks.map((x) => x.wert).join(" ")));
      }
      this.gespieltEl.replaceChildren(h("b", { text: "Schon gespielt:" }), ...zeilen);
    } else this.gespieltEl.replaceChildren();
    if (sp.spiel?.ouvert && sp.alleinspieler > 0) {
      this.offenEl.replaceChildren(h("span", { text: `Offene Karten von ${NAMEN[sp.alleinspieler]}:` }),
        h("div.kartenreihe", {}, sortiereSkatHand(sp.haende[sp.alleinspieler], sp.spiel).map((x) => karteElement(x))));
    } else this.offenEl.replaceChildren();
  }

  handAnzeige() { return sortiereSkatHand(this.sp.haende[0], this.sp.spiel); }

  /**
   * Eigene Hand zeichnen. opts: waehlbar, spielbar(k), gewaehltId, tippId, onTap(k)
   */
  zeigeHand(hand, { waehlbar = false, spielbar = () => true, gewaehlt = new Set(), tippId = null, onTap = null, markiere = false, austeilen = false } = {}) {
    this.handEl.classList.toggle("waehlbar", waehlbar);
    this.handBereich.hidden = hand.length === 0;
    const n = hand.length;
    this.handEl.replaceChildren(...hand.map((k, i) => {
      const el = karteElement(k, { tag: onTap ? "button" : "div" });
      if (onTap) { el.type = "button"; el.onclick = debounced(() => onTap(k)); }
      if (waehlbar && markiere) el.classList.add(spielbar(k) ? "spielbar" : "unspielbar");
      if (gewaehlt.has(k.id)) el.classList.add("gewaehlt");
      if (tippId === k.id) el.classList.add("tipp");
      const mitte = (n - 1) / 2, d = (i - mitte) * Math.min(3.2, 18 / Math.max(1, n - 1)); // Fächer nie breiter als ±9°
      el.style.setProperty("--dreh", `${d}deg`);
      el.style.setProperty("--heb", `${Math.abs(i - mitte) * 1.6}px`);
      if (austeilen) { el.classList.add("austeilen"); el.style.setProperty("--verz", `${i * 0.07}s`); }
      return h("div.slot", {}, el);
    }));
  }

  /** Fragen und Tafeln im mittleren Bereich. */
  aktionen(...knoepfe) { this.aktionenEl.replaceChildren(...knoepfe.filter(Boolean)); this.nachOben(); }
  /** Feste Knopfleiste direkt über der Hand (immer mit dem Daumen erreichbar). */
  leiste(...knoepfe) { this.leisteEl.replaceChildren(...knoepfe.filter(Boolean)); }

  /** Frage mit Antwortknöpfen. optionen: [{id, text, primaer, klasse, voll}] */
  frage(text, optionen, { hilfe = null, spalten = 2 } = {}) {
    return this.warte((ende) => {
      const raster = h(`div.wahlraster${spalten === 3 ? ".drei" : ""}`, {}, optionen.map((o) => h(`button.knopf${o.primaer ? ".primaer" : ""}${o.voll ? ".voll" : ""}${o.klasse ? "." + o.klasse : ""}`, { type: "button", text: o.text, onclick: debounced(() => ende(o.id)) })));
      this.aktionen(h("p.frage", { text }), raster);
      if (hilfe) this.hilfe(hilfe);
    }, () => { this.aktionen(); });
  }

  /* ---------------------------------------------------------------- Reizen */
  async reizen() {
    const sp = this.sp;
    this.limits = [];
    let blatt = null;
    const antwort = (f, ja) => { merkeGebot(sp, f, ja); reizAntwort(sp.reizung, ja); };
    while (reizFrage(sp.reizung)) {
      const f = reizFrage(sp.reizung);
      this.reizDran = f.spieler;
      this.zeichne();
      this.zeigeHand(this.handAnzeige());
      if (f.spieler === 0) {
        let hilfe = null;
        if (this.voll) {
          blatt ??= await denke("blatt", { sp, i: 0 });
          if (!this.lebt) return false;
          const lim = blatt.limit, kand = blatt.chancen[0];
          const rollen = `Du bist <b>${this.rolle(0)}</b>. ${f.art === "hoeren" ? `${NAMEN[sp.reizung.sager]} sagt dir einen Wert; mit „Ja“ hältst du, mit „Passe“ steigst du aus.` : f.art === "sagen" ? `Du sagst ${NAMEN[sp.reizung.hoerer]} Werte an – oder passt.` : "Beide haben gepasst. Du darfst mit 18 selbst spielen."}`;
          const urteil = lim ? `Dein Blatt trägt bis etwa <b>${lim}</b>. Beste Aussicht: ${spielName(kand.spiel, BLATT)}, gewinnt mit Skataufnahme in etwa ${prozent(kand.p)} der Fälle.` : `Dein Blatt ist eher schwach (beste Aussicht: ${spielName(kand.spiel, BLATT)} mit ${prozent(kand.p)}). <b>Passen</b> ist richtig – ein verlorenes Spiel kostet doppelt.`;
          hilfe = `${rollen}<br>${urteil}`;
        } else if (this.wenig) {
          hilfe = `Du bist <b>${this.rolle(0)}</b>.`;
        }
        this.zeichneReizleiste(f.wert, blatt?.limit ?? null);
        let text, ja;
        if (f.art === "sagen") { text = `Willst du ${f.wert} sagen?`; ja = `${f.wert} sagen`; }
        else if (f.art === "hoeren") { text = `${NAMEN[sp.reizung.sager]} sagt ${f.wert}. Hältst du?`; ja = `Ja, ${f.wert}`; }
        else { text = "Beide haben gepasst. Spielst du selbst für 18?"; ja = "Ja, ich spiele"; }
        const a = await this.frage(text, [{ id: "ja", text: ja, primaer: true }, { id: "passe", text: "Passe" }], { hilfe });
        this.hilfe();
        if (!a) return false;
        antwort(f, a === "ja");
        this.zeichneReizleiste();
        this.status(a === "ja" ? (f.art === "hoeren" ? "Du: „Ja.“" : `Du: „${f.wert}.“`) : "Du: „Passe.“");
        if (a === "ja") klang.reiz();
        if (!(await this.pause(600))) return false;
      } else {
        this.status(`${NAMEN[f.spieler]} überlegt …`);
        this.laune(f.spieler, "denkt");
        this.zeichneReizleiste(f.wert);
        const [limit] = await Promise.all([this.limits[f.spieler] ?? denke("limit", { sp, i: f.spieler, stufe: this.e.staerke }), sleep(denkpause(Math.random, 700))]);
        if (!this.lebt) return false;
        this.limits[f.spieler] = limit;
        const ja = f.wert != null && f.wert <= limit;
        antwort(f, ja);
        this.zeichneReizleiste();
        const name = NAMEN[f.spieler];
        this.status(!ja ? `${name}: „Passe.“` : f.art === "hoeren" ? `${name}: „Ja.“` : f.art === "vorhand" ? `${name} spielt selbst für 18.` : `${name}: „${f.wert}.“`);
        this.sagt(f.spieler, !ja ? spruch("passe") : f.art === "hoeren" ? spruch("ja") : f.art === "vorhand" ? "Ich spiel!" : `${f.wert}!`, { klasse: ja ? "laut" : "" });
        if (ja) klang.reiz();
        this.laune(f.spieler, ja ? "stolz" : "neutral");
        this.zeichne();
        if (!(await this.pause(1000))) return false;
      }
    }
    this.reizDran = null;
    this.reizEl.replaceChildren();
    return true;
  }

  /* ---------------------------------------------------------------- Mensch ist Alleinspieler */
  waehleZwei(hand, { text, knopf, tippFn = null }) {
    let gew = [];
    let tipp = new Set();
    return this.warte((ende) => {
      const los = h("button.knopf.primaer", { type: "button", text: knopf, disabled: true });
      const render = () => {
        this.zeigeHand(hand, {
          waehlbar: true, gewaehlt: new Set(gew.map((g) => g.id)),
          onTap: (k) => {
            if (gew.some((g) => g.id === k.id)) gew = gew.filter((g) => g.id !== k.id);
            else { gew.push(k); if (gew.length > 2) gew.shift(); }
            los.disabled = gew.length !== 2;
            this.handInfo.textContent = gew.length ? `Gewählt: ${gew.map(kartenName).join(" und ")}` : "";
            render();
          },
        });
        this.handEl.querySelectorAll(".karte").forEach((el, i) => el.classList.toggle("tipp", tipp.has(hand[i].id)));
      };
      los.onclick = debounced(() => { if (gew.length === 2) ende(gew); });
      const reihe = [los];
      if (tippFn) reihe.push(h("button.knopf", { type: "button", text: "Tipp", onclick: debounced(async () => { const t = await tippFn(); if (!this.lebt || !los.isConnected) return; tipp = new Set(t); render(); }) }));
      this.aktionen(h("p.frage", { text }));
      this.leiste(...reihe);
      render();
    }, () => { this.aktionen(); this.leiste(); this.handInfo.textContent = ""; });
  }

  async menschAnsage(wert) {
    const sp = this.sp;
    const kartenMitSkat = [...sp.urHaende[0], ...sp.urSkat];
    const a = await this.frage(`Du spielst, gereizt bis ${wert}. Nimmst du den Skat auf?`,
      [{ id: "skat", text: "Skat aufnehmen", primaer: true }, { id: "hand", text: "Hand spielen" }],
      { hilfe: this.voll ? "<b>Skat aufnehmen</b>: Du siehst die zwei Karten, nimmst sie in die Hand und drückst dann zwei beliebige Karten. <b>Hand</b>: Der Skat bleibt liegen, dein Spiel ist eine Stufe mehr wert – nur bei sehr gutem Blatt." : null });
    if (!a) return false;
    const hand = a === "hand";
    if (!hand) {
      const skatKarten = [...sp.skat];
      nimmSkat(sp, 0);
      this.stapelEl.hidden = true;
      this.slots.forEach((s) => s.karte.replaceChildren());
      this.slots[0].karte.replaceChildren(h("div.skatzeige", {}, skatKarten.map((x) => karteElement(x))));
      this.stichEl.classList.add("skat");
      this.status(`Im Skat lagen ${skatKarten.map(kartenName).join(" und ")}.`);
      this.zeigeHand(sortiereSkatHand(sp.haende[0], null));
      if (!(await this.pause(1800))) return false;
      if (this.voll) this.hilfe("<b>Drücken:</b> Lege zwei Karten weg, die sonst verloren gehen – etwa eine blanke Zehn. Trümpfe und Asse behalten. Das Gedrückte zählt am Ende für dich.");
      const zwei = await this.waehleZwei(sortiereSkatHand(sp.haende[0], null), {
        text: "Tippe zwei Karten an, die du drückst.", knopf: "Diese zwei drücken",
        tippFn: this.voll ? () => denke("druecken", { hand12: sp.haende[0], wert, vorhand: sp.vorhand === 0 }).then((d) => { if (this.lebt) this.hilfe(`<b>Tipp:</b> ${d.druecken.map(kartenName).join(" und ")} drücken, dann ${spielName(d.spiel, BLATT)} spielen. Gewinnt in etwa ${prozent(d.p)} der Fälle.`); return d.druecken.map((x) => x.id); }) : null,
      });
      if (!zwei) return false;
      druecke(sp, 0, zwei);
      this.hilfe();
      this.stichEl.classList.remove("skat");
      this.zeichneSlots([], []);
    }
    this.zeigeHand(sortiereSkatHand(sp.haende[0], null));

    while (this.lebt) {
      // Lernhilfe: Tabelle aller Spielarten
      let hilfe = null;
      if (this.wenig) {
        const tab = h("table", {}, h("tr", {}, h("th", { text: "Spiel" }), h("th", { text: "Spitzen" }), h("th.zahl", { text: "Wert" }), h("th.zahl", { text: "Chance" })));
        const p = await denke("chancen", { hand: sp.haende[0], skatAugen: hand ? 8 : augenSumme(sp.skat), vorhand: sp.vorhand === 0, spiele: SPIELE });
        if (!this.lebt) return false;
        const zeilen = SPIELE.map((c, i) => ({ s: neuesSpielObjekt(c.art, { ...c, hand }), p: p[i] })).sort((x, y) => y.p - x.p);
        for (const { s, p } of zeilen) {
          const spz = spitzen(kartenMitSkat, s);
          const w = s.art === "null" ? nullWert(s) : spielwert(s, { spitzenAnzahl: spz.anzahl }).wert;
          const max = s.art === "null" ? w : spielwert(s, { spitzenAnzahl: spz.anzahl, schneider: true }).wert;
          const klasse = w >= wert ? "reicht" : max >= wert ? "knapp" : "nein";
          // Beim Handspiel bleibt der Skat geheim: Spitzen und Wert ohne ihn zeigen
          const spzZeigen = hand ? spitzen(sp.haende[0], s) : spz;
          const wZeigen = hand && s.art !== "null" ? spielwert(s, { spitzenAnzahl: spzZeigen.anzahl }).wert : w;
          tab.append(h(`tr.${hand ? (wZeigen >= wert ? "reicht" : "nein") : klasse}`, {}, h("td", { text: spielName(s, BLATT).replace("-Spiel", "") }), h("td", { text: s.art === "null" ? "–" : `${spzZeigen.mit ? "mit" : "ohne"} ${spzZeigen.anzahl}` }), h("td.zahl", { text: String(wZeigen) }),
            h("td.zahl", { text: hand ? prozent(p) : w >= wert ? prozent(p) : max >= wert ? "nur m. Schneider" : "überreizt" })));
        }
        hilfe = h("div", {}, h("div", { html: `Gereizt: <b>${wert}</b>. Dein Spiel muss mindestens so viel wert sein.${hand ? " Der Skat kann die Spitzen noch ändern." : ""}` }), tab);
      }
      const farben = FARBEN_UI.map((f) => ({ id: f.id, text: `${f.symbol} ${f.name}` }));
      const art = await this.frage("Welches Spiel sagst du an?", [...farben, { id: "grand", text: "Grand" }, { id: "null", text: "Null" }], { hilfe, spalten: 3 });
      this.hilfe();
      if (!art) return false;
      let spiel = art === "grand" || art === "null" ? neuesSpielObjekt(art, { hand }) : neuesSpielObjekt("farbe", { trumpf: art, hand });
      if (art === "null") {
        const o = await this.frage("Null offen (ouvert) spielen? Dann sehen alle deine Karten – zählt 46 statt 23.", [{ id: "nein", text: "Nein, verdeckt", primaer: true }, { id: "ja", text: "Ja, ouvert" }]);
        if (!o) return false;
        if (o === "ja") spiel = neuesSpielObjekt("null", { hand, ouvert: true });
      } else if (hand) {
        const o = await this.frage("Möchtest du etwas ansagen? Jede Ansage bringt eine Stufe mehr – aber wenn du sie nicht schaffst, ist das Spiel verloren, egal wie viele Augen du hast.", [
          { id: "nichts", text: "Nichts ansagen (61 Augen reichen)", primaer: true, voll: true }, { id: "schneider", text: "Schneider ansagen: ich schaffe 90 Augen" },
          { id: "schwarz", text: "Schwarz ansagen: ich mache alle 10 Stiche" }, { id: "ouvert", text: "Ouvert: offen spielen – zählt als Schwarz angesagt", voll: true }],
          { hilfe: this.wenig ? "<b>Für Anfänger: Nichts ansagen.</b> Schneider angesagt heißt: unter 90 Augen verloren. Schwarz angesagt (und Ouvert) heißt: ein einziger Stich der Gegner, und du hast verloren – auch mit 100 Augen." : null });
        this.hilfe();
        if (!o) return false;
        spiel = neuesSpielObjekt(spiel.art, { ...spiel, schneiderAngesagt: o === "schneider", schwarzAngesagt: o === "schwarz", ouvert: o === "ouvert" });
      }
      const warnung = ueberreizHinweis(spiel, kartenMitSkat, wert);
      if (warnung) {
        const w = await this.frage(warnung, [{ id: "anders", text: "Anderes Spiel oder andere Ansage wählen", primaer: true, voll: true }, { id: "trotzdem", text: "Trotzdem spielen (riskant)", voll: true }]);
        if (!w) return false;
        if (w === "anders") continue;
      }
      sageAn(sp, 0, wert, spiel);
      return true;
    }
    return false;
  }

  /* ---------------------------------------------------------------- Kontra */
  async kontraRunde() {
    const sp = this.sp;
    if (!this.e.kontra || sp.spiel.art === "ramsch" || sp.spiel.art === "null") return true;
    const a = sp.alleinspieler;
    for (let p = 0; p < 3; p++) {
      if (p === a || sp.kontra) continue;
      if (p === 0) {
        const x = await this.frage(`${NAMEN[a]} spielt ${spielName(sp.spiel, BLATT)}. Kontra geben? Dann zählt das Spiel doppelt.`, [{ id: "nein", text: "Kein Kontra", primaer: true }, { id: "kontra", text: "Kontra!" }]);
        if (!x) return false;
        sp.kontra = x === "kontra";
      } else if (await denke("kontra", { sp, i: p, stufe: this.e.staerke })) {
        sp.kontra = true;
        this.status(`${NAMEN[p]}: „Kontra!“`);
        if (!(await this.pause(1200))) return false;
      }
    }
    if (sp.kontra) {
      if (a === 0) {
        const x = await this.frage("Kontra! Sagst du Re? Dann zählt es noch einmal doppelt.", [{ id: "nein", text: "Kein Re", primaer: true }, { id: "re", text: "Re!" }]);
        if (!x) return false;
        sp.re = x === "re";
      } else if (await denke("re", { sp, i: a, stufe: this.e.staerke })) {
        sp.re = true;
        this.status(`${NAMEN[a]}: „Re!“`);
        if (!(await this.pause(1200))) return false;
      }
    }
    return true;
  }

  /* ---------------------------------------------------------------- Kartenspiel */
  async menschZug() {
    const sp = this.sp;
    let tippId = null;
    let gewaehlt = null;
    // Während du überlegst, bewertet der Computer im Hintergrund deine Karten: für den Tipp und den Rückblick danach.
    const bewertung = sp.spiel.art === "ramsch" || gueltigeKarten(sp, 0).length < 2 ? null : denke("zuege", { sp: structuredClone(sp), i: 0 }).catch(() => null);
    while (this.lebt) {
      this.zeichne();
      const hand = this.handAnzeige();
      const legal = gueltigeKarten(sp, 0);
      const istLegal = (k) => legal.some((x) => x.id === k.id);
      const gef = sp.stich.karten.length ? bedienFarbe(sp.stich.karten[0], sp.spiel) : null;
      const gefText = gef == null ? "" : gef === "trumpf" ? "Trumpf" : farbNameSkat(gef, BLATT);
      if (!tippId) {
        if (!sp.stich.karten.length) this.status("Du spielst aus.");
        else this.status(this.wenig ? `Du bist dran. Gefordert: ${gefText}.` : "Du bist dran.");
      }
      if (this.voll && !tippId) {
        if (!sp.stich.karten.length) this.hilfe(sp.alleinspieler === 0
          ? "Du spielst aus. Faustregel als Alleinspieler: erst <b>Trumpf ziehen</b>, dann <b>Asse abholen</b>."
          : sp.spiel.art === "null" ? "Spiel Farben an, in denen der Alleinspieler hohe Karten haben könnte – er muss drunterbleiben." : `Du spielst aus. Dein Partner ist <b>${NAMEN[sp.alleinspieler === 1 ? 2 : 1]}</b>. ${sp.alleinspieler === 1 ? "Der Alleinspieler sitzt direkt nach dir: spiele eine <b>lange</b> Farbe." : "Der Alleinspieler sitzt hinter deinem Partner: spiele eine <b>kurze</b> Farbe."}`);
        else {
          const si = stichSieger(sp.stich.karten, sp.spiel);
          const bestSp = sp.stich.spieler[si];
          const vorn = `${NAMEN[bestSp]} liegt vorn mit ${kartenName(sp.stich.karten[si])}`;
          const hat = legal.length < hand.length || hand.some((k) => bedienFarbe(k, sp.spiel) === gef);
          const text = hat ? `<b>${gefText}</b> ist gefordert – du hast ${gefText}, also musst du bedienen.` : `<b>${gefText}</b> ist gefordert, du hast kein ${gefText} mehr: Du darfst <b>stechen</b> oder eine beliebige Karte <b>abwerfen</b>.`;
          const partner = bestSp !== 0 && istPartei(sp, 0, bestSp) ? " Das ist dein Partner – wenn du nicht höher musst, <b>schmiere</b> ihm Augen." : "";
          this.hilfe(`${vorn}. ${text}${partner}`);
        }
      }
      const knoepfe = [];
      if (this.voll) knoepfe.push(h("button.knopf", { type: "button", text: "Tipp", onclick: debounced(() => this._ende?.({ typ: "tipp" })) }));
      if (this.voll && this.undo) knoepfe.push(h("button.knopf.leise", { type: "button", text: "Zug zurück", onclick: debounced(() => this._ende?.({ typ: "zurueck" })) }));
      let ausspielen = null;
      if (!this.e.direkt) {
        ausspielen = h("button.knopf.primaer", { type: "button", text: gewaehlt ? "Karte spielen" : "Karte antippen", disabled: !gewaehlt, onclick: debounced(() => { if (gewaehlt) this._ende?.({ typ: "spielen", karte: gewaehlt }); }) });
      }
      const wahl = await this.warte((ende) => {
        this.zeigeHand(hand, {
          waehlbar: true, markiere: this.wenig, spielbar: istLegal, tippId, gewaehlt: new Set(gewaehlt ? [gewaehlt.id] : []),
          onTap: (k) => {
            if (!istLegal(k)) return ende({ typ: "illegal", karte: k });
            if (this.e.direkt || (gewaehlt && gewaehlt.id === k.id)) return ende({ typ: "spielen", karte: k });
            ende({ typ: "waehlen", karte: k });
          },
        });
        this.leiste(ausspielen, ...knoepfe);
        if (!this.e.direkt) this.handInfo.textContent = gewaehlt ? `${kartenName(gewaehlt)} gewählt – noch einmal antippen spielt sie.` : (this.wenig ? "Grün = erlaubt · 1× antippen wählt, 2× spielt" : "1× antippen wählt, 2× spielt");
        else this.handInfo.textContent = this.wenig ? "Grün = erlaubt · antippen spielt sofort" : "";
      }, () => { this.leiste(); });
      if (!wahl) return false;
      if (wahl.typ === "waehlen") { gewaehlt = wahl.karte; continue; }
      if (wahl.typ === "tipp") {
        this.status("Einen Moment …");
        await sleep(30);
        const r = (await bewertung) ?? (await denke("zuege", { sp, i: 0 }));
        if (!this.lebt) return false;
        const t = r.karte;
        tippId = t.id;
        this.status(`Tipp: ${kartenName(t)}`);
        const box = h("div", {}, h("div", { html: `<b>${kartenName(t)}.</b> ${tippGrund(sp, t)}` }));
        if (r.zuege?.length > 1) box.append(this.chancenListe(r.zuege.slice(0, 4)));
        this.hilfe(box);
        continue;
      }
      if (wahl.typ === "zurueck") {
        this.sp = structuredClone(this.undo);
        this.undo = null; tippId = null; gewaehlt = null;
        this.protokoll.length = 10 - this.sp.haende[0].length;
        this.status("Dein letzter Zug wurde zurückgenommen.");
        return "zurueck";
      }
      if (wahl.typ === "illegal") {
        const k = wahl.karte;
        const grund = gef === "trumpf" ? `Trumpf ist gefordert und du hast noch Trumpf${sp.spiel.art !== "null" ? " (Buben zählen als Trumpf)" : ""} – den musst du zugeben.` : `${gefText} ist gefordert und du hast noch ${gefText} – die musst du bedienen${sp.spiel.art !== "null" && istBube(k) ? ". Der Bube ist Trumpf, keine Farbkarte" : ""}.`;
        this.status(`${kartenName(k)} geht nicht.`);
        this.hilfe(`<b>${kartenName(k)} darfst du nicht legen.</b> ${grund}`);
        gewaehlt = null;
        if (!(await this.pause(300))) return false;
        continue;
      }
      // spielen
      this.undo = this.voll ? structuredClone(sp) : null;
      const eintrag = { stich: sp.stiche.length, karte: wahl.karte, zuege: null };
      this.protokoll[10 - sp.haende[0].length] = eintrag;
      bewertung?.then((r) => { eintrag.zuege = r?.zuege?.map(({ karte, sieg }) => ({ karte, sieg })) ?? null; });
      this.handInfo.textContent = "";
      this.hilfe();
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
    const r = spieleKarte(sp, p, karte);
    if (!r.ok) throw new Error("Skat: ungültiger Zug " + r.grund);
    this.zeigeHand(this.handAnzeige());
    klang.karte();
    if (!r.stichFertig) {
      this.zeichne(karte.id);
      if (p !== 0) this.status(`${NAMEN[p]} spielt ${kartenName(karte)}.`);
      return this.pause(p === 0 ? 350 : 800);
    }
    const st = sp.stiche.at(-1);
    this.zeichne();
    this.zeichneSlots(st.karten, st.spieler, karte.id);
    this.slots.forEach((s, q) => s.el.classList.toggle("sieger", q === st.sieger));
    const au = augenSumme(st.karten);
    this.status(st.sieger === 0 ? `Du bekommst den Stich (${au} Augen).` : `${NAMEN[st.sieger]} bekommt den Stich (${au} Augen).`);
    const meineSeite = istPartei(sp, 0, st.sieger);
    klang.stich(meineSeite);
    if (st.sieger > 0) { this.sagt(st.sieger, spruch(au >= 10 ? "stichGewonnen" : "ja")); this.laune(st.sieger, "froh"); }
    [1, 2].forEach((q) => { if (q !== st.sieger && !istPartei(sp, q, st.sieger)) { this.laune(q, au >= 10 ? "sauer" : "neutral"); if (au >= 14 && Math.random() < 0.5) this.sagt(q, spruch("stichVerloren")); } });
    if (this.voll) this.hilfe(stichErklaerung(st, sp.spiel));
    const ok = await this.pause(this.voll ? 2000 : 1300);
    this.slots.forEach((s) => s.karte.querySelectorAll(".karte").forEach((k) => k.classList.add("einsammeln")));
    await this.pause(420);
    this.slots.forEach((s) => s.el.classList.remove("sieger"));
    [1, 2].forEach((q) => this.laune(q, "neutral"));
    this.hilfe();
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
    if (gesichert?.phase === "spiel") {
      this.sp = gesichert.sp;
      this.protokoll = gesichert.protokoll ?? [];
      this.undo = null;
      this.phase("spiel");
      this.handInfo.textContent = "";
      this.hilfe();
      [1, 2].forEach((q) => this.laune(q, "neutral"));
      this.zeichne();
      this.zeigeHand(this.handAnzeige());
      this.status("Dein Spiel von vorhin geht weiter.");
      if (!(await this.pause(1500))) return null;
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
    this.stapelEl.hidden = false;
    if (!gesichert) this.sichere("reizen");
    this.undo = null;
    this.phase("reizen");
    this.handInfo.textContent = "";
    this.hilfe();
    [1, 2].forEach((q) => this.laune(q, "neutral"));
    this.zeichne();
    this.zeigeHand(this.handAnzeige(), { austeilen: true });
    if (sp.haende[0].filter(istBube).length === 4) { const a = verleihe("der-alte"); if (a) this.neueAbzeichen.push(a); }
    this.status(`${sp.uebung ? "Gleiche Karten, neuer Versuch (zählt nicht). " : gesichert ? "Weiter mit deinen Karten von vorhin. " : ""}${geber === 0 ? "Du gibst" : `${NAMEN[geber]} gibt`}. Du bist ${this.rolle(0)}.`);
    if (this.voll) this.hilfe(this.rolle(0) === "Vorhand" ? "Als <b>Vorhand</b> hörst du beim Reizen und spielst die erste Karte aus." : this.rolle(0) === "Mittelhand" ? "Als <b>Mittelhand</b> beginnst du das Reizen: Du sagst der Vorhand Werte an." : "Als <b>Hinterhand</b> (Geber) reizt du zuletzt – gegen den, der übrig bleibt.");
    if (!(await this.pause(1800))) return null;

    if (!(await this.reizen())) return null;
    const rz = reizErgebnis(sp.reizung);
    if (rz.alleGepasst) {
      if (!this.e.ramsch) {
        this.status("Alle haben gepasst – eingepasst. Es wird neu gegeben.");
        this.hilfe();
        if (!(await this.pause(2000))) return null;
        return { eingepasst: true };
      }
      this.status("Alle haben gepasst – Ramsch! Wer die meisten Augen bekommt, verliert.");
      if (this.voll) this.hilfe("<b>Ramsch</b> (Hausregel): Jeder spielt für sich, nur die Buben sind Trumpf. Wer am Ende die meisten Augen hat, bekommt sie als Minuspunkte. Der Skat geht an den Gewinner des letzten Stichs.");
      if (!(await this.pause(2200))) return null;
      starteRamsch(sp);
    } else {
      const a = rz.alleinspieler;
      if (a === 0) {
        if (!(await this.menschAnsage(rz.wert))) return null;
      } else {
        this.status(`${NAMEN[a]} hat das Reizen gewonnen (${rz.wert}) und überlegt …`);
        if (!(await this.pause(1200))) return null;
        const d = await denke("ansage", { sp, i: a, wert: rz.wert, stufe: this.e.staerke });
        if (!this.lebt) return null;
        if (d.hand) sageAn(sp, a, rz.wert, d.hand);
        else {
          nimmSkat(sp, a);
          druecke(sp, a, d.druecken);
          sageAn(sp, a, rz.wert, d.spiel);
        }
        this.status(`${NAMEN[a]} spielt ${spielName(sp.spiel, BLATT)}.`);
        const kurz = sp.spiel.art === "grand" ? "Grand" : sp.spiel.art === "null" ? "Null" : farbNameSkat(sp.spiel.trumpf, BLATT);
        this.sagt(a, `${kurz}${sp.spiel.ouvert ? " ouvert" : sp.spiel.hand ? " Hand" : ""}!`, { klasse: "laut", ms: 2600 });
        this.laune(a, "stolz");
        if (this.voll) {
          const partner = NAMEN[a === 1 ? 2 : 1];
          const trumpf = sp.spiel.art === "null" ? "Es gibt <b>keinen Trumpf</b>; Reihenfolge A K D B 10 9 8 7. Ihr müsst versuchen, ihm einen Stich aufzuzwingen." : sp.spiel.art === "grand" ? "Trumpf sind <b>nur die vier Buben</b>." : `Trumpf sind die <b>Buben und alle ${farbNameSkat(sp.spiel.trumpf, BLATT)}-Karten</b>.`;
          this.hilfe(`${NAMEN[a]} ist Alleinspieler. Du spielst zusammen mit <b>${partner}</b>; eure Augen zählen gemeinsam, ihr braucht <b>60</b>. ${trumpf}`);
        }
        this.zeichne();
        if (!(await this.pause(this.voll ? 3200 : 1800))) return null;
      }
      if (!(await this.kontraRunde())) return null;
    }
    return true;
  }

  /** Die zehn Stiche bis zur Abrechnung. Vor jedem Zug wird der Stand gemerkt. */
  async stiche() {
    this.undo = null;
    this.hilfe();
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
    this.zeichne();
    this.zeigeHand(this.handAnzeige());
    return this.abrechnung();
  }

  /* ---------------------------------------------------------------- Abrechnung */
  async abrechnung() {
    const sp = this.sp;
    const e = spielErgebnis(sp);
    const box = h("div.box.abrechnung");
    let eintrag;
    if (e.ramsch) {
      let text;
      if (e.durchmarsch != null) text = `Durchmarsch! ${NAMEN[e.durchmarsch]} hat alle Stiche: +${e.punkte[e.durchmarsch]}.`;
      else text = `${e.verlierer.map((q) => NAMEN[q]).join(" und ")} ${e.verlierer.length > 1 ? "haben" : e.verlierer[0] === 0 ? "hast" : "hat"} die meisten Augen (${Math.max(...e.augen)}) und ${e.verlierer.length > 1 ? "bekommen" : e.verlierer[0] === 0 ? "bekommst" : "bekommt"} sie als Minuspunkte.`;
      box.append(h("h2", { text: "Ramsch" }), h("p.ergebnis", { text }), h("p.hinweis", { text: `Augen: Du ${e.augen[0]} · Lena ${e.augen[1]} · Max ${e.augen[2]}` }));
      eintrag = { spiel: "Ramsch", alleinspieler: null, punkte: e.punkte, gewonnen: null };
    } else {
      const a = e.alleinspieler;
      const wer = a === 0 ? "Du" : NAMEN[a];
      const verb = e.gewonnen ? (a === 0 ? "gewinnst" : "gewinnt") : (a === 0 ? "verlierst" : "verliert");
      const detail = sp.spiel.art === "null" ? (e.gewonnen ? "ohne einen Stich" : `– ${e.sticheAllein ? "ein Stich war zu viel" : ""}`) : `mit ${e.augenAllein} Augen`;
      const titel = `${wer} ${verb} ${spielName(sp.spiel, BLATT)}${sp.spiel.ouvert && sp.spiel.art !== "null" ? " (= Schwarz angesagt)" : ""} ${detail}`.replace(/\s+/g, " ").trim();
      box.append(h("h2", { text: titel }));
      const marken = [];
      if (e.ueberreizt) marken.push("Überreizt!");
      if (sp.spiel.art !== "null") { if (e.schwarz) marken.push("Schwarz"); else if (e.schneider) marken.push("Schneider"); }
      box.append(h(`p.ergebnis.${e.gewonnen ? "gewonnen" : "verloren"}`, { text: `${e.listenwert > 0 ? "+" : ""}${e.listenwert} Punkte für ${wer === "Du" ? "dich" : wer}${marken.length ? " · " + marken.join(" · ") : ""}` }));
      if (sp.spiel.art !== "null") box.append(h("p.hinweis", { text: `Augen: ${wer} ${e.augenAllein} (davon ${augenSumme(sp.skat)} aus dem Skat: ${sp.skat.map(kartenName).join(", ")}) – Gegenspieler ${120 - e.augenAllein}.` }));
      // Rechnung
      const r = h("div.rechnung");
      for (const [l, w] of rechnungZeilen(e, sp.spiel)) r.append(h("span", { text: l }), h("span.rechts", { text: w }));
      if (e.ueberreizt) {
        r.append(h("span", { text: `Gereizt ${sp.reizwert} – das Spiel ist weniger wert: überreizt. Es zählt das nächste Vielfache von ${e.grund}` }), h("span.rechts", { text: String(e.wert) }));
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
        if (warum) box.append(h("div.lernhilfe.warum", { html: `<b>Warum verloren?</b><br>${warum}` }));
      }
      if (this.wenig) {
        let lehre = "";
        if (a === 0) {
          if (e.ueberreizt) lehre = "Lehre: Zähle vor dem Reizen die Spitzen und rechne Grundwert × (Spitzen + 1). Nur bis zu diesem Wert reizen – Schneider nie einplanen.";
          else if (sp.spiel.schwarzAngesagt || sp.spiel.schneiderAngesagt) lehre = "Lehre: Ansagen (Schneider, Schwarz, Ouvert) nur mit einem Blatt, das wirklich nichts abgibt. Für den Anfang: nichts ansagen.";
          else if (!e.gewonnen && e.augenAllein >= 50) lehre = "Knapp verloren. Prüfe: Hättest du anders drücken können, damit mehr Augen bei dir landen?";
          else if (!e.gewonnen) lehre = "Das Blatt war wohl zu schwach für ein Alleinspiel. Passen kostet nichts – ein verlorenes Spiel kostet doppelt.";
          else if (e.schneider) lehre = "Stark – Schneider bringt eine Stufe extra.";
          else lehre = "Gut gemacht. Mit 61 Augen ist das Spiel sicher gewonnen.";
        } else {
          lehre = e.gewonnen ? `${NAMEN[a]} hat gewonnen. Als Gegenspieler zählen eure Augen zusammen – ihr habt ${120 - e.augenAllein} geholt, 60 wären nötig gewesen.` : `Gut verteidigt! Zusammen mit ${NAMEN[a === 1 ? 2 : 1]} hast du ${120 - e.augenAllein} Augen geholt.`;
        }
        box.append(h("div.lernhilfe", { html: lehre }));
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
      box.append(h("div.zugguete", {}, h("b", { text: `Entscheidende Züge: ${stark} von ${urteile.length} stark` }), h("span", { text: schwach ? `${schwach === 1 ? "Ein Zug hat" : `${schwach} Züge haben`} deutlich Siegchance gekostet. Der Rückblick zeigt, wo.` : "Kein schwacher Zug dabei." })));
    }
    if (sp.uebung) {
      speicher.schreib("laufend", null);
      box.append(h("p.hinweis", { text: "Übungsspiel mit gleichen Karten – zählt nicht für Liste und Rang." }));
    } else {
      eintrag.nr = this.liste.length + 1;
      eintrag.datum = new Date().toISOString().slice(0, 10);
      this.liste.push(eintrag);
      this.aufAenderung(this.liste);
      // Spiel ist gewertet: gemerkten Stand löschen und den nächsten Geber festhalten (sonst zählte es nach Neuladen doppelt).
      speicher.schreib("laufend", null);
      speicher.schreib("geber", (sp.geber + 1) % 3);
      // Spaß: Erfahrung, Abzeichen, Stimmung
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
          [1, 2].forEach((q) => { this.laune(q, "sauer"); });
          this.sagt(1, spruch("gegnerVerloren"), { ms: 3000 }); this.sagt(2, spruch("gegnerVerloren"), { ms: 3000 });
        } else if (a !== 0 && !e.gewonnen) {
          xp += 30; freude = true;
          if (zaehle("verteidigt") >= 5) merk("verteidiger");
          this.laune(a, "sauer"); this.laune(a === 1 ? 2 : 1, "froh");
          this.sagt(a, spruch("spielVerloren"), { ms: 3000 });
        } else if (a !== 0 && e.gewonnen) {
          this.laune(a, "stolz"); this.sagt(a, spruch("spielGewonnen"), { ms: 3000 });
        } else {
          [1, 2].forEach((q) => this.laune(q, "froh"));
        }
      }
      if (freude) { klang.sieg(); konfetti(); } else klang.niederlage();
      const erg = gibXp(xp, "Spiel");
      neu.push(...this.neueAbzeichen); this.neueAbzeichen = [];
      if (erg.aufgestiegen) { klang.abzeichen(); box.append(h("div.gewinn.aufstieg", {}, medaille("★"), h("div", {}, h("b", { text: `Neuer Rang: ${erg.aufgestiegen.name}` }), h("span", { text: erg.aufgestiegen.text })))); }
      for (const x of neu) box.append(h("div.gewinn", {}, medaille(x.icon), h("div", {}, h("b", { text: `Abzeichen: ${x.name}` }), h("span", { text: x.text }))));
      if (neu.length && !erg.aufgestiegen) klang.abzeichen();
      box.append(h("p.hinweis", { text: `+${xp + neu.length * 50} Erfahrung` }));
      const summe = [0, 0, 0];
      for (const z of this.liste) z.punkte.forEach((x, i) => (summe[i] += x));
      box.append(h("p.hinweis", { text: `Liste nach ${this.liste.length} Spiel${this.liste.length > 1 ? "en" : ""}: Du ${summe[0]} · Lena ${summe[1]} · Max ${summe[2]}` }));
    }

    this.hilfe();
    this.status("");
    this.handInfo.textContent = "";
    this.phase("ende");
    while (this.lebt) {
      const wahl = await this.warte((ende) => {
        this.aktionen(box);
        this.leiste(h("button.knopf.primaer", { type: "button", text: "Nächstes Spiel", onclick: debounced(() => ende("weiter")) }),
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
      const box = h("div.rueckblick");
      if (nr === 0) {
        box.append(h("h2", { text: "Rückblick: So lagen die Karten" }));
        for (const p of [0, 1, 2]) box.append(h("div.rhand", {}, h("b", { text: `${NAMEN[p]}${p === a ? " (Alleinspieler)" : ""}` }), klein([...sp.haende[p], ...sp.stiche.flatMap((s) => s.karten.filter((_, j) => s.spieler[j] === p))])));
        box.append(h("div.rhand", {}, h("b", { text: sp.spiel.art === "ramsch" || !sp.skatAufgenommen ? "Skat" : "Gedrückt" }), klein(sp.skat)));
        const soll = h("p.hinweis", { text: a == null ? "" : "Rechne aus, was möglich war …" });
        box.append(soll);
        perfekt.then((w) => { soll.textContent = w == null ? "" : sp.spiel.art === "null" ? (w ? "Bei bestem Spiel aller wäre der Null zu gewinnen gewesen." : "Bei bestem Spiel aller war der Null nicht zu gewinnen.") : `Mit offenen Karten und bestem Spiel aller hätte ${a === 0 ? "dein Alleinspiel" : NAMEN[a]} ${w} Augen gebracht (gespielt: ${sp.augen[a]}).`; });
      } else {
        const st = sp.stiche[nr - 1], vorher = sp.stiche.slice(0, nr - 1);
        const bis = sp.stiche.slice(0, nr).filter((s) => s.sieger === a).reduce((x, s) => x + augenSumme(s.karten), 0);
        box.append(h("h2", { text: `Stich ${nr} von ${seiten}` }),
          h("div.rstich", {}, st.karten.map((k, j) => h(`div${st.spieler[j] === st.sieger ? ".sieger" : ""}`, {}, karteElement(k), h("span", { text: NAMEN[st.spieler[j]] })))),
          h("p.hinweis", { text: `${st.sieger === 0 ? "Du bekommst" : `${NAMEN[st.sieger]} bekommt`} ${augenSumme(st.karten)} Augen.${a == null || sp.spiel.art === "null" ? "" : ` ${a === 0 ? "Du hast" : `${NAMEN[a]} hat`} danach ${bis} Augen${sp.skatAufgenommen ? ` und ${augenSumme(sp.skat)} im Gedrückten` : ""}.`}` }));
        const u = zugUrteil(this.protokoll[nr - 1]);
        if (u) {
          const text = u.note === "stark" ? "Starker Zug." : u.mein.karte.id === u.best.karte.id ? "Beste Karte." : `${u.note === "ok" ? "Ordentlich, besser war" : "Hier war besser:"} ${kartenName(u.best.karte)}.`;
          box.append(h(`div.lernhilfe.urteil.${u.note}`, {}, h("b", { text: `Dein Zug: ${kartenName(u.mein.karte)}. ` }), text, this.chancenListe([...new Set([u.best, u.mein, ...this.protokoll[nr - 1].zuege])].slice(0, 4).sort((x, y) => y.sieg - x.sieg), u.mein.karte.id),
            h("small", { text: "Siegchance deiner Seite, gerechnet nur mit dem, was du in diesem Moment wissen konntest." })));
        } else if (this.protokoll[nr - 1]) box.append(h("p.hinweis", { text: this.protokoll[nr - 1].zuege ? "Hier war deine Kartenwahl fast ohne Einfluss auf Sieg oder Niederlage." : "Hier hattest du keine Wahl." }));
        const rest = (p) => [...sp.haende[p], ...sp.stiche.slice(vorher.length).flatMap((s) => s.karten.filter((_, j) => s.spieler[j] === p))];
        for (const p of [0, 1, 2]) box.append(h("div.rhand", {}, h("b", { text: `${NAMEN[p]} vor dem Stich` }), klein(rest(p))));
      }
      const w = await this.warte((ende) => {
        this.aktionen(box);
        this.leiste(h("button.knopf", { type: "button", text: "‹", "aria-label": "Stich zurück", disabled: nr === 0, onclick: () => ende("vor") }),
          h("button.knopf.primaer", { type: "button", text: nr === seiten ? "Zur Abrechnung" : nr === 0 ? "Stich für Stich ansehen" : "Nächster Stich", onclick: () => ende(nr === seiten ? "ende" : "nach") }),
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
