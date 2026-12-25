// Skat lernen – App-Hülle: Bereiche Lernen · Üben · Spielen · Erfolge, Menü am Tisch, Einstellungen, Offline-Registrierung.
import { h, sleep, debounced, toast, speicher } from "./ui.js";
import { karteElement, kartenName } from "./deck.js";
import { zeichen, PORTRAET } from "./zeichen.js";
import { erscheine } from "./flug.js";
import { ICON, blatt, begriffeVerlinken, popupZu, leistenfarbe } from "./buehne.js";
import { KAPITEL, kapitelAnsicht } from "./lernen.js";
import { THEMEN, erzeugeAufgabe, pruefeAntwort } from "./aufgaben.js";
import { SkatSpiel, STANDARD, NAMEN } from "./spiel.js";
import { neuesRaetsel, fortsetzung } from "./raetsel.js";
import { spielName, farbNameSkat, sortiereSkatHand } from "./skatregeln.js";
import { klang, fortschritt, rang, gibXp, zaehle, verleihe, ABZEICHEN, aufFortschritt, zaehler, setzeTon, istTonAn } from "./spass.js";

const inhalt = document.getElementById("inhalt");
const tabs = [...document.querySelectorAll(".tabs button")];
let einstellungen = { ...STANDARD, ...speicher.lies("einstellungen", {}) };
let laufendesSpiel = null;
let aktuellerTab = null;

let letzteSeite = "lernen"; // dorthin führt der Pfeil am Spieltisch

aufFortschritt((ev) => {
  // Am Spieltisch keine Einblendungen: Abzeichen und Rang stehen dort in der Abrechnung.
  if (aktuellerTab === "spielen") return;
  if (ev.typ === "abzeichen") toast(`Abzeichen: ${ev.abzeichen.name}`, "gut", 2600);
  else if (ev.aufgestiegen) toast(`Neuer Rang: ${ev.aufgestiegen.name}`, "gut", 2600);
});

/* ================================================================ Navigation */
function zeige(tab, unter = null) {
  if (laufendesSpiel && tab !== "spielen") { laufendesSpiel.stop(); laufendesSpiel = null; }
  popupZu();
  aktuellerTab = tab;
  if (tab !== "spielen") letzteSeite = tab;
  tabs.forEach((b) => { b.classList.toggle("aktiv", b.dataset.tab === tab); if (b.dataset.tab === tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  document.body.classList.toggle("im-spiel", tab === "spielen");
  leistenfarbe();
  window.scrollTo(0, 0);
  speicher.schreib("tab", tab);
  ({ lernen: lernenAnsicht, ueben: uebenAnsicht, spielen: spielenAnsicht, liste: erfolgeAnsicht })[tab](unter);
  if (tab !== "spielen") erscheine(inhalt);
}
tabs.forEach((b) => (b.onclick = () => zeige(b.dataset.tab)));
const zurueckKnopf = (text, fn) => h("button.zurueck", { type: "button", onclick: fn }, h("span", { html: ICON.zurueck }), text);
/** Symbol auf einer kleinen Kachel; erledigt = mit Haken in der Ecke. */
const kachel = (name, { erledigt = false, voll = false } = {}) => h(`span.kachel${voll ? ".voll" : ""}`, { html: zeichen(name) }, erledigt ? h("i.haken", { html: ICON.ok }) : null);
/** Zeile einer Liste: vorn Nummer oder Haken, Titel, kleiner Text, rechts eine Angabe. */
const zeile = ({ vorn = null, titel, text, rechts = "", klasse = "", onclick }) => h("li", {}, h(`button.zeile${klasse}`, { type: "button", onclick }, vorn, h("span.ztext", {}, h("b", { text: titel }), h("small", { text })), rechts ? h("span.zrechts", { text: rechts }) : null, h("span.zpfeil", { html: ICON.weiter })));

/* ================================================================ Lernen */
const KURZTITEL = { karten: "Karten und Augen", spielarten: "Was ist Trumpf?", tisch: "Tisch und Rollen", bedienen: "Bedienen und Stechen", reizen: "Reizen", abrechnen: "Gewinnen und Abrechnen", taktik: "Taktik", woerter: "Wörterbuch" };
/** Lesedauer aus der Textlänge (etwa 160 Wörter je Minute, Übungen im Text brauchen länger). */
const dauer = new Map();
const lesedauer = (kap) => {
  if (kap.id === "woerter") return "Zum Nachschlagen";
  if (!dauer.has(kap.id)) dauer.set(kap.id, Math.max(2, Math.round(kapitelAnsicht(kap).textContent.split(/\s+/).length / 160)));
  return `${dauer.get(kap.id)} Minuten`;
};
function lernenAnsicht(kapId = null) {
  const gelesen = new Set(speicher.lies("gelesen", []));
  if (kapId) {
    const kap = KAPITEL.find((k) => k.id === kapId);
    const idx = KAPITEL.indexOf(kap);
    const naechstes = KAPITEL[idx + 1];
    if (!gelesen.has(kap.id)) { gelesen.add(kap.id); speicher.schreib("gelesen", [...gelesen]); gibXp(15, "Kapitel"); }
    if (gelesen.size >= KAPITEL.length) verleihe("leseratte");
    const artikel = kapitelAnsicht(kap);
    if (kap.id !== "woerter") begriffeVerlinken(artikel);
    inhalt.replaceChildren(
      zurueckKnopf("Lernen", () => zeige("lernen")),
      h("h1", { text: kap.titel }), h("p.unterzeile", { text: kap.kurz }),
      artikel,
      h("div.knopfstapel", {},
        h("button.knopf.haupt", { type: "button", text: naechstes ? `Weiter: ${KURZTITEL[naechstes.id]}` : "Zum Üben", onclick: () => (naechstes ? zeige("lernen", naechstes.id) : zeige("ueben")) }),
        naechstes ? h("button.knopf", { type: "button", text: "Dazu passend üben", onclick: () => zeige("ueben", passendesThema(kap.id)) }) : null),
    );
    return;
  }
  const dran = KAPITEL.find((k) => !gelesen.has(k.id)); // das nächste ungelesene Kapitel ist leicht hinterlegt
  inhalt.replaceChildren(h("h1", { text: "Lernen" }), h("p.unterzeile", { text: `${gelesen.size} von ${KAPITEL.length} Kapiteln gelesen` }),
    h("ol.zeilen", {}, KAPITEL.map((kap, i) => zeile({
      vorn: kachel(kap.id, { erledigt: gelesen.has(kap.id), voll: kap === dran }),
      titel: `${i + 1}. ${KURZTITEL[kap.id]}`, text: gelesen.has(kap.id) ? "Gelesen" : lesedauer(kap), klasse: kap === dran ? ".jetzt" : "", onclick: () => zeige("lernen", kap.id) }))));
}
const passendesThema = (kapId) => ({ karten: "augen", spielarten: "trumpf", bedienen: "bedienen", reizen: "reizwert", abrechnen: "spielwert", taktik: "alles", tisch: "stich", woerter: "alles" })[kapId] ?? "alles";

/* ================================================================ Üben */
function uebenAnsicht(themaId = null) {
  const beste = speicher.lies("beste", {});
  if (themaId === "raetsel") return raetselAnsicht();
  if (themaId) return quiz(THEMEN.find((t) => t.id === themaId));
  const geloest = zaehler("raetsel");
  inhalt.replaceChildren(h("h1", { text: "Üben" }), h("p.unterzeile", { text: "Jede Übung hat zehn Aufgaben" }),
    h("ul.zeilen", {}, THEMEN.map((t) => zeile({ vorn: kachel(t.id), titel: t.titel, text: t.text, rechts: beste[t.id] == null ? "" : `${beste[t.id]}/10`, onclick: () => zeige("ueben", t.id) })),
      zeile({ vorn: kachel("raetsel"), titel: "Endspiel-Rätsel", text: "Alle Karten liegen offen. Finde die beste.", rechts: geloest ? `${geloest} gelöst` : "", onclick: () => zeige("ueben", "raetsel") })));
}

async function quiz(thema) {
  const runden = 10;
  let richtig = 0;
  let serie = speicher.lies("serie", 0);
  const zaehlerEl = h("div.zaehler");
  const balken = h("div.balken", {}, h("i"));
  const frageEl = h("p.qfrage");
  const stichEl = h("div.imstich");
  const platz = h("div.kartenwahl");
  const antworten = h("div.antworten");
  const erkl = h("div.erklaerung");
  const weiter = h("button.knopf.haupt.breit", { type: "button", text: "Weiter", hidden: true });
  inhalt.replaceChildren(zurueckKnopf("Üben", () => zeige("ueben")), h("h1", { text: thema.titel }),
    h("div.quiz", {}, zaehlerEl, balken, frageEl, stichEl, platz, antworten, erkl, weiter));
  const lebt = () => aktuellerTab === "ueben" && inhalt.contains(frageEl);
  const zeigeZaehler = (r) => { zaehlerEl.replaceChildren(h("span", { text: `Aufgabe ${r + 1} von ${runden}` }), h("span", { text: `${richtig} richtig` })); };

  let letzterTyp = null;
  for (let r = 0; r < runden; r++) {
    if (!lebt()) return;
    let typ = thema.typen[r % thema.typen.length];
    if (thema.typen.length > 1 && typ === letzterTyp) typ = thema.typen[(r + 1) % thema.typen.length];
    letzterTyp = typ;
    const a = erzeugeAufgabe(typ);
    zeigeZaehler(r);
    balken.firstChild.style.width = `${(r / runden) * 100}%`;
    frageEl.textContent = a.frage;
    erkl.textContent = ""; erkl.className = "erklaerung";
    weiter.hidden = true;
    stichEl.replaceChildren();
    if (a.stich) stichEl.append(h("span", { text: "Im Stich liegt:" }), ...a.stich.map((k) => karteElement(k)));
    platz.classList.toggle("viele", a.karten.length > 5);

    const antwort = await new Promise((loese) => {
      if (!lebt()) return loese(null);
      if (a.antwort === "karte") {
        antworten.replaceChildren();
        platz.replaceChildren(...a.karten.map((k) => { const el = karteElement(k, { tag: "button" }); el.type = "button"; el.onclick = debounced(() => loese(k.id)); return el; }));
      } else {
        platz.replaceChildren(...a.karten.map((k) => karteElement(k)));
        const opts = a.antwort === "janein" ? [{ w: true, t: "Ja, Trumpf" }, { w: false, t: "Nein" }] : a.optionen.map((o) => ({ w: o, t: String(o) }));
        antworten.replaceChildren(...opts.map((o) => h("button.knopf", { type: "button", text: o.t, onclick: debounced(() => loese(o.w)) })));
      }
    });
    if (antwort == null || !lebt()) return;
    const ok = pruefeAntwort(a, antwort);
    if (ok) { richtig++; serie++; klang.richtig(); gibXp(10, "Übung"); if (serie >= 10) verleihe("serie"); }
    else { serie = 0; klang.falsch(); }
    speicher.schreib("serie", serie);
    if (a.antwort === "karte") {
      platz.querySelectorAll("button.karte").forEach((b, i) => { b.onclick = null; b.classList.add(a.richtig.includes(a.karten[i].id) ? "markiert" : "blass"); });
    } else {
      const opts = a.antwort === "janein" ? [true, false] : a.optionen;
      antworten.querySelectorAll("button").forEach((b, i) => { b.onclick = null; b.disabled = true; if (opts[i] === a.richtig) b.classList.add("richtig"); else if (opts[i] === antwort) b.classList.add("falsch"); });
    }
    erkl.className = `erklaerung ${ok ? "gut" : "schlecht"}`;
    erkl.replaceChildren(h("b", { text: ok ? "Richtig" : "Nicht ganz" }), h("p", {}, a.erklaerung));
    zeigeZaehler(r);
    weiter.hidden = false;
    weiter.textContent = r + 1 === runden ? "Ergebnis" : "Weiter";
    const w = await new Promise((loese) => { weiter.onclick = () => loese(true); });
    if (!w || !lebt()) return;
  }
  const beste = speicher.lies("beste", {});
  const neuerRekord = beste[thema.id] == null || richtig > beste[thema.id];
  if (neuerRekord) { beste[thema.id] = richtig; speicher.schreib("beste", beste); }
  if (richtig === runden) { verleihe("zehn-von-zehn"); gibXp(30, "Bonus"); klang.sieg(); }
  else if (richtig >= 8) klang.richtig();
  inhalt.replaceChildren(zurueckKnopf("Üben", () => zeige("ueben")), h("h1", { text: thema.titel }),
    h("p.grosszahl", {}, h("b", { text: String(richtig) }), ` von ${runden} richtig`),
    h("p", { text: richtig === runden ? "Alles richtig." : richtig >= 8 ? "Sehr gut. Fast alles richtig." : richtig >= 5 ? "Gut dabei. Das passende Kapitel hilft beim Rest." : "Lies das passende Kapitel und versuch es dann noch einmal." }),
    ...(neuerRekord && richtig ? [h("p.leise", { text: "Das ist dein bestes Ergebnis." })] : []),
    h("div.knopfstapel", {},
      h("button.knopf.haupt.breit", { type: "button", text: "Noch einmal", onclick: () => zeige("ueben", thema.id) }),
      h("button.knopf.breit", { type: "button", text: "Andere Übung", onclick: () => zeige("ueben") })));
}

/* ================================================================ Endspiel-Rätsel */
function raetselAnsicht() {
  let stufe = speicher.lies("raetselstufe", 1), serie = 0;
  const platz = h("div.raetsel");
  const stufen = h("div.segment", { role: "group", "aria-label": "Schwierigkeit" });
  const zeichneStufen = () => stufen.replaceChildren(...[[1, "3 Karten"], [2, "4 Karten"], [3, "5 Karten"]].map(([w, t]) => h(`button${w === stufe ? ".aktiv" : ""}`, { type: "button", "aria-pressed": String(w === stufe), text: t, onclick: () => { stufe = w; speicher.schreib("raetselstufe", w); zeichneStufen(); neu(); } })));
  inhalt.replaceChildren(zurueckKnopf("Üben", () => zeige("ueben")), h("h1", { text: "Endspiel-Rätsel" }), stufen, platz);
  zeichneStufen();
  function neu() {
    const r = neuesRaetsel(Math.random, stufe);
    if (!r) return neu();
    const trumpf = r.spiel.art === "grand" ? "Grand: Trumpf sind nur die Buben" : `Trumpf sind Buben und ${farbNameSkat(r.spiel.trumpf)}`;
    const partner = r.allein === 1 ? "Max" : "Lena";
    const rolle = r.allein === 0 ? "Du spielst allein gegen Lena und Max." : `${NAMEN[r.allein]} spielt allein. ${partner} ist dein Partner.`;
    const hand = (p) => sortiereSkatHand(r.haende[p], r.spiel);
    const loesung = h("div.rloesung", { "aria-live": "polite" });
    const eigene = h("div.reigene", {}, hand(0).map((k) => { const el = karteElement(k, { tag: "button" }); el.type = "button"; el.dataset.id = k.id; el.onclick = () => antwort(k); return el; }));
    platz.replaceChildren(
      h("div.rgegner", {}, [1, 2].map((p) => h("div", {}, h("i.pbild", { html: PORTRAET[p] }), h("b", { text: NAMEN[p] }), h("span", { text: r.allein === 0 ? "Gegner" : p === r.allein ? "Alleinspieler" : "dein Partner" }), h("div.kartenreihe.eng", {}, hand(p).map((k) => karteElement(k)))))),
      h("div.rfrage", {}, h("p", { text: `${rolle} ${trumpf}.` }), h("p.rziel", { text: `Du spielst aus. ${r.allein === 0 ? "Hole" : "Holt zusammen"} mindestens ${r.ziel} der ${r.summe} Augen.` })),
      eigene, loesung);
    let fertig = false;
    function antwort(k) {
      if (fertig) return; fertig = true;
      const ok = k.id === r.richtig;
      const werte = r.werte, linie = (karte) => fortsetzung(r.haende, r.spiel, r.allein, 0, karte, 1);
      eigene.querySelectorAll("button").forEach((b) => { b.disabled = true; b.classList.add(b.dataset.id === r.richtig ? "markiert" : b.dataset.id === k.id ? "falschewahl" : "blass"); });
      const satz = (karte) => { const l = linie(karte), e = l.at(-1); return `${l.map((x) => `${NAMEN[x.spieler]} ${kartenName(x.karte)}`).join(", ")} – ${e.sieger === 0 ? "Stich für dich" : `Stich für ${NAMEN[e.sieger]}`} (${e.augen} Augen).`; };
      if (ok) { serie++; klang.richtig(); gibXp(10 + 5 * stufe, "Rätsel"); if (zaehle("raetsel") >= 25) verleihe("raetsel"); } else { serie = 0; klang.falsch(); }
      loesung.replaceChildren(h(`div.erklaerung.${ok ? "gut" : "schlecht"}`, {},
        h("b", { text: ok ? "Richtig" : `Besser war ${kartenName(werte[0].karte)}` }),
        h("p", { text: `Bestes Spiel nach ${kartenName(werte[0].karte)}: ${satz(werte[0].karte)}` }), ok ? null : h("p", { text: `Nach ${kartenName(k)}: ${satz(k)}` }),
        h("div.chancen", {}, werte.map((w) => h(`div.chance${w.karte.id === k.id ? ".mein" : ""}`, {}, h("span", { text: kartenName(w.karte) }), h("span.cbalken", {}, h("i", { style: { width: `${Math.round(100 * w.augen / r.summe)}%` } })), h("b", { text: `${w.augen} Augen` }))))),
        h("button.knopf.haupt.breit", { type: "button", text: "Nächstes Rätsel", onclick: neu }));
      loesung.lastChild.scrollIntoView({ block: "end", behavior: "smooth" });
    }
    window.scrollTo(0, 0);
  }
  neu();
}

/* ================================================================ Spielen */
function spielenAnsicht() {
  if (laufendesSpiel) laufendesSpiel.stop();
  inhalt.replaceChildren();
  laufendesSpiel = new SkatSpiel(inhalt, {
    einstellungen,
    liste: speicher.lies("liste", []),
    aufAenderung: (l) => speicher.schreib("liste", l),
    zurueck: () => zeige(letzteSeite),
    menue: tischMenue,
  });
  laufendesSpiel.start().catch((err) => { console.error(err); speicher.schreib("laufend", null); toast("Fehler im Spiel. Es wird neu gegeben.", "warn"); if (aktuellerTab === "spielen") spielenAnsicht(); });
}

/** Menü am Tisch: alles, was beim Spielen selten gebraucht wird. */
function tischMenue() {
  const spiel = laufendesSpiel;
  const punkt = (bild, text, fn, aktiv = true) => h("button.menuepunkt", { type: "button", disabled: !aktiv, onclick: fn }, h("span.kzeichen", { html: zeichen(bild) }), text);
  blatt("Menü", (zu) => [
    punkt("zug", "Letzten Zug zurücknehmen", () => { zu(); spiel.zugZurueck(); }, spiel.kannZurueck),
    punkt("karten", "Gespielte Karten ansehen", () => { zu(); spiel.zeigeGespielt(); }, spiel.hatStiche),
    punkt("regler", "Einstellungen", () => { zu(); einstellungenDialog(); }),
    punkt("neu", "Spiel abbrechen und neu geben", () => {
      if (!confirm("Das laufende Spiel abbrechen? Es wird nicht gewertet.")) return;
      zu(); spiel.stop(); laufendesSpiel = null; speicher.schreib("laufend", null); spielenAnsicht();
    }),
  ]);
}

/* ================================================================ Erfolge */
function erfolgeAnsicht() {
  const liste = speicher.lies("liste", []);
  const f = fortschritt();
  const r = rang(f.xp);
  const summe = [0, 0, 0];
  for (const z of liste) z.punkte.forEach((x, i) => (summe[i] += x));
  const fmt = (x) => (x ? h(`span.${x > 0 ? "plus" : "minus"}`, { text: x > 0 ? `+${x}` : `−${-x}` }) : "–");
  const zeilen = liste.map((z) => h("tr", {}, h("td", { text: String(z.nr) }),
    h("td", {}, z.alleinspieler == null ? "" : `${NAMEN[z.alleinspieler]}: `, z.spiel, z.gewonnen === false ? h("small", { text: " verloren" }) : null),
    ...z.punkte.map((x) => h("td.zahl", {}, fmt(x)))));
  const eigene = liste.filter((z) => z.alleinspieler === 0);
  const gegen = liste.filter((z) => z.alleinspieler != null && z.alleinspieler !== 0);
  const verteidigt = gegen.filter((z) => z.gewonnen === false).length;
  const abzeichen = [...ABZEICHEN].sort((a, b) => f.abzeichen.includes(b.id) - f.abzeichen.includes(a.id));
  inhalt.replaceChildren(...[
    h("h1", { text: "Erfolge" }),
    h("p.unterzeile", { text: `Dein Rang: ${r.name}` }),
    h("div.balken", { role: "img", "aria-label": `${Math.round(r.anteil * 100)} Prozent bis zum nächsten Rang` }, h("i", { style: { width: `${Math.round(r.anteil * 100)}%` } })),
    h("p.leise", { text: r.naechster ? `${f.xp} Erfahrung, noch ${r.naechster.ab - f.xp} bis ${r.naechster.name}` : `${f.xp} Erfahrung, höchster Rang` }),
    h("h2", { text: "Punkteliste" }),
    liste.length ? h("div.tabellenrahmen", {}, h("table.liste", {},
      h("thead", {}, h("tr", {}, h("th", { text: "Nr." }), h("th", { text: "Spiel" }), ...NAMEN.map((n) => h("th.zahl", { text: n })))),
      h("tbody", {}, zeilen.reverse().slice(0, 50)),
      h("tfoot", {}, h("tr", {}, h("td"), h("td", { text: "Summe" }), ...summe.map((x) => h("td.zahl", { text: String(x).replace("-", "−") })))))) : h("p.leise", { text: "Hier steht nach jedem Spiel, wer wie viele Punkte hat." }),
    liste.length ? bilanz(liste, eigene, gegen, verteidigt) : null,
    h("h2", { text: "Abzeichen" }), h("p.leise", { text: `${f.abzeichen.length} von ${ABZEICHEN.length} erreicht` }),
    h("ul.abzeichen", {}, abzeichen.map((a) => { const da = f.abzeichen.includes(a.id); return h(`li${da ? "" : ".offen"}`, {}, kachel(a.id, { voll: da }), h("span.ztext", {}, h("b", { text: a.name }), h("small", { text: a.text })), da ? h("span.znr.ok", { html: ICON.ok, role: "img", "aria-label": "erreicht" }) : null); })),
    h("h2", { text: "App" }),
    h("ul.zeilen", {}, zeile({ vorn: kachel("regler"), titel: "Einstellungen", text: "Lernhilfe, Gegner, Töne, Hausregeln", onclick: einstellungenDialog }),
      liste.length ? zeile({ vorn: kachel("muell"), titel: "Punkteliste neu beginnen", text: "Rang und Abzeichen bleiben", onclick: () => {
        if (confirm("Punkteliste wirklich löschen und neu beginnen? Rang und Abzeichen bleiben.")) { speicher.schreib("liste", []); zeige("liste"); }
      } }) : null),
  ].filter(Boolean));
}

/** Bilanz: wie gut spielst du welche Spiele, wie stark sind deine Züge? */
function bilanz(liste, eigene, gegen, verteidigt) {
  const quote = (z) => `${z.filter((x) => x.gewonnen).length} von ${z.length}`;
  const artVon = (z) => z.art ?? (/^Grand/.test(z.spiel) ? "grand" : /^Null/.test(z.spiel) ? "null" : "farbe");
  const reihen = [["Farbspiele", "farbe"], ["Grand", "grand"], ["Null", "null"]].map(([n, art]) => [n, eigene.filter((z) => artVon(z) === art)]).filter(([, z]) => z.length);
  const mitZuegen = liste.filter((z) => z.zuege).slice(-20);
  const stark = mitZuegen.reduce((a, z) => a + z.zuege[0], 0), alle = mitZuegen.reduce((a, z) => a + z.zuege[1], 0);
  return h("div", {}, h("h2", { text: "Bilanz" }), h("table.liste", {}, h("tbody", {},
    reihen.map(([n, z]) => h("tr", {}, h("td", { text: `${n} gewonnen` }), h("td.zahl", { text: quote(z) }))),
    gegen.length ? h("tr", {}, h("td", { text: "Alleinspieler besiegt" }), h("td.zahl", { text: `${verteidigt} von ${gegen.length}` })) : null,
    alle ? h("tr", {}, h("td", { text: `Starke Züge (letzte ${mitZuegen.length} Spiele)` }), h("td.zahl", { text: `${Math.round((100 * stark) / alle)} %` })) : null)));
}

/* ================================================================ Stand sichern und auf ein anderes Gerät mitnehmen */
const VORSATZ = "skat-lernen:";
function sichern() {
  const daten = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(VORSATZ)) daten[k.slice(VORSATZ.length)] = localStorage.getItem(k); }
  const url = URL.createObjectURL(new Blob([JSON.stringify({ app: "skat-lernen", v: 1, daten })], { type: "application/json" }));
  const a = h("a", { href: url, download: `skat-stand-${new Date().toISOString().slice(0, 10)}.json` });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  toast("Gesichert. Die Datei liegt bei deinen Downloads.", "gut", 3000);
}
async function wiederherstellen(datei) {
  try {
    const x = JSON.parse(await datei.text());
    if (x.app !== "skat-lernen" || !x.daten || typeof x.daten !== "object") throw new Error("fremde Datei");
    for (const w of Object.values(x.daten)) JSON.parse(w); // erst alles prüfen, dann schreiben
    if (!confirm("Den Stand auf diesem Gerät durch die Sicherung ersetzen?")) return;
    if (laufendesSpiel) { laufendesSpiel.stop(); laufendesSpiel = null; }
    Object.keys(localStorage).filter((k) => k.startsWith(VORSATZ)).forEach((k) => localStorage.removeItem(k));
    for (const [k, w] of Object.entries(x.daten)) localStorage.setItem(VORSATZ + k, w);
    location.reload();
  } catch { toast("Das ist keine Sicherung dieser App. Wähle die Datei „skat-stand-…json“.", "warn", 3500); }
}

/* ================================================================ Einstellungen */
function einstellungenDialog() {
  const segment = (key, optionen, { lies = () => einstellungen[key], setze = (w) => { einstellungen[key] = w; speicher.schreib("einstellungen", einstellungen); } } = {}) => {
    const seg = h("div.segment");
    const render = () => seg.replaceChildren(...optionen.map((o) => h(`button${lies() === o.wert ? ".aktiv" : ""}`, { type: "button", text: o.text, onclick: () => { setze(o.wert); render(); } })));
    render();
    return seg;
  };
  const feld = (bild, titel, text, el) => h("div.einstellung", {}, h("b", {}, h("span.kzeichen", { html: zeichen(bild) }), titel), h("p", { text }), el);
  blatt("Einstellungen", (zu) => [
    feld("tipp", "Lernhilfe", "Voll: Tipp-Knopf, erlaubte Karten, Zug zurück. Wenig: nur erlaubte Karten.", segment("hilfe", [{ wert: "voll", text: "Voll" }, { wert: "wenig", text: "Wenig" }, { wert: "keine", text: "Keine" }])),
    feld("gegner", "Gegner", "Lena reizt mutig, Max vorsichtig. Ab „Stark“ schließen beide auf deine Karten.", segment("staerke", [{ wert: 1, text: "Leicht" }, { wert: 2, text: "Mittel" }, { wert: 3, text: "Stark" }, { wert: 4, text: "Meister" }])),
    feld("legen", "Karte spielen", "Zweimal antippen ist sicherer, sofort geht schneller.", segment("direkt", [{ wert: false, text: "Zweimal" }, { wert: true, text: "Sofort" }])),
    feld("ton", "Töne", "Karten, Stiche und Spielende", segment("ton", [{ wert: true, text: "An" }, { wert: false, text: "Aus" }], { lies: istTonAn, setze: (w) => { setzeTon(w); if (w) klang.tipp(); } })),
    feld("alles", "Ramsch", "Hausregel: Wenn alle passen, wird Ramsch gespielt.", segment("ramsch", [{ wert: false, text: "Aus" }, { wert: true, text: "An" }])),
    feld("blitz", "Kontra / Re", "Hausregel: Die Gegenspieler können das Spiel verdoppeln.", segment("kontra", [{ wert: false, text: "Aus" }, { wert: true, text: "An" }])),
    h("div.knopfstapel", {}, h("button.knopf.haupt", { type: "button", text: "Fertig", onclick: zu }), h("button.knopf", { type: "button", text: "Spielstand als Datei sichern", onclick: sichern }),
      h("label.knopf", {}, "Spielstand einlesen", h("input", { type: "file", accept: "application/json,.json", hidden: true, onchange: (e) => { if (e.target.files[0]) wiederherstellen(e.target.files[0]); } }))),
    h("p.leise", { text: "Dein Spiel und deine Punkte bleiben auf diesem Gerät gespeichert. Mit der Datei nimmst du sie auf ein anderes Gerät mit." }),
  ], { beimSchliessen: () => laufendesSpiel?.setze(einstellungen) });
}

/* ================================================================ Start */
zeige(speicher.lies("tab", "lernen"));
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
