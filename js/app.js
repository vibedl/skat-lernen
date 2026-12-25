// Skat lernen – App-Hülle: Bereiche Lernen · Üben · Spielen · Erfolge, Rang im Kopf, Einstellungen, Offline-Registrierung.
import { h, sleep, debounced, toast, speicher } from "./ui.js";
import { karteElement, kartenName, farbForm } from "./deck.js";
import { begriffeVerlinken, popupZu, derAlte, leistenfarbe } from "./buehne.js";
import { KAPITEL, kapitelAnsicht } from "./lernen.js";
import { THEMEN, erzeugeAufgabe, pruefeAntwort } from "./aufgaben.js";
import { SkatSpiel, STANDARD, NAMEN } from "./spiel.js";
import { ALLE_KARTEN } from "./meister.js";
import { neuesRaetsel, fortsetzung } from "./raetsel.js";
import { spielName, farbNameSkat, sortiereSkatHand } from "./skatregeln.js";
import { klang, konfetti, fortschritt, rang, gibXp, zaehle, verleihe, hatAbzeichen, ABZEICHEN, RAENGE, aufFortschritt, zeigeAbzeichen, zeigeAufstieg, medaille, zaehler, setzeTon, istTonAn } from "./spass.js";

const inhalt = document.getElementById("inhalt");
const tabs = [...document.querySelectorAll(".tabs button")];
let einstellungen = { ...STANDARD, ...speicher.lies("einstellungen", {}) };
let laufendesSpiel = null;
let aktuellerTab = null;

/* ================================================================ Rang im Kopf */
const plakette = document.getElementById("rangplakette");
function zeichneRang() {
  const r = rang();
  plakette.replaceChildren(h("span.stern", { text: String(RAENGE.indexOf(RAENGE.find((x) => x.name === r.name)) + 1) }),
    h("span.rangtext", {}, h("span.rangname", { text: r.name }), h("span.xpbalken", {}, h("i", { style: { width: `${Math.round(r.anteil * 100)}%` } }))));
}
plakette.onclick = () => zeige("liste");
aufFortschritt((ev) => {
  zeichneRang();
  // Am Spieltisch keine schwebenden Einblendungen: Abzeichen und Aufstieg stehen dort in der Abrechnung.
  if (aktuellerTab === "spielen") return;
  if (ev.typ === "abzeichen") setTimeout(() => zeigeAbzeichen(ev.abzeichen), 300);
  if (ev.typ === "xp" && ev.aufgestiegen) setTimeout(() => zeigeAufstieg(ev.aufgestiegen), 900);
});
zeichneRang();

/* ================================================================ Navigation */
const infoPlatz = document.getElementById("spielansage");
function zeige(tab, unter = null) {
  if (laufendesSpiel && tab !== "spielen") { laufendesSpiel.stop(); laufendesSpiel = null; }
  popupZu();
  infoPlatz.replaceChildren();
  aktuellerTab = tab;
  tabs.forEach((b) => b.classList.toggle("aktiv", b.dataset.tab === tab));
  inhalt.classList.toggle("spielfeld", tab === "spielen");
  document.body.classList.toggle("im-spiel", tab === "spielen");
  leistenfarbe();
  window.scrollTo(0, 0);
  speicher.schreib("tab", tab);
  ({ lernen: lernenAnsicht, ueben: uebenAnsicht, spielen: spielenAnsicht, liste: erfolgeAnsicht })[tab](unter);
}
tabs.forEach((b) => (b.onclick = () => zeige(b.dataset.tab)));
const PFEIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.500 5.500L8 12l6.500 6.500"/></svg>';
const zurueckKnopf = (text, fn) => h("button.zurueck", { type: "button", onclick: fn }, h("span", { html: PFEIL }), text);
/** Großes, angeschnittenes Zeichen auf einer Farbkachel: Kartenfarbe oder Wert. */
const zeichen = (z) => h("span.kz", { "aria-hidden": "true", ...(["kreuz", "pik", "herz", "karo"].includes(z) ? { html: farbForm(z) } : { text: z }) });
const haken = () => h("span.haken", { html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.500 12.500l4.500 4.500 8.500-9.500"/></svg>' });

/* ================================================================ Lernen */
const KAPITEL_BILD = { karten: ["herz", "A"], spielarten: ["kreuz", "kreuz"], tisch: ["karo", "3"], bedienen: ["gelb", "herz"], reizen: ["lila", "18"], abrechnen: ["pik", "61"], taktik: ["minze", "karo"], woerter: ["orange", "ß"] };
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
      zurueckKnopf("Alle Kapitel", () => zeige("lernen")),
      h(`div.kapitelkopf.f-${KAPITEL_BILD[kap.id][0]}`, {}, zeichen(KAPITEL_BILD[kap.id][1]), h("h2", { text: kap.titel }), h("p", { text: kap.kurz })),
      artikel,
      h("div.knopfreihe", { style: { marginTop: "18px" } },
        naechstes ? h("button.knopf.primaer.breit", { type: "button", text: `Weiter: ${naechstes.titel}`, onclick: () => zeige("lernen", naechstes.id) })
          : h("button.knopf.primaer.breit", { type: "button", text: "Jetzt üben", onclick: () => zeige("ueben") }),
        h("button.knopf.breit", { type: "button", text: "Dazu passend üben", onclick: () => zeige("ueben", passendesThema(kap.id)) })),
    );
    return;
  }
  // Das nächste ungelesene Kapitel steht groß oben, die übrigen darunter als Farbfeld
  const dran = KAPITEL.find((k) => !gelesen.has(k.id)) ?? null;
  const kachel = (kap, gross) => h(`button.feld.f-${KAPITEL_BILD[kap.id][0]}${gross ? ".gross" : ""}`, { type: "button", onclick: () => zeige("lernen", kap.id) },
    zeichen(KAPITEL_BILD[kap.id][1]), h("h3", { text: kap.titel }), gross ? h("p", { text: kap.kurz }) : null, gross ? h("span.los", { text: gelesen.size ? "Weiterlernen" : "Hier anfangen" }) : gelesen.has(kap.id) ? h("span.fertig", { "aria-label": "gelesen" }, haken()) : null);
  inhalt.replaceChildren(...[
    h("h2.seitentitel", { text: dran ? (gelesen.size ? "Weiter geht’s" : "Lerne Skat") : "Alles gelesen" }),
    h("div.wegleiste", { role: "img", "aria-label": `${gelesen.size} von ${KAPITEL.length} Kapiteln gelesen` }, KAPITEL.map((k) => h(`i${gelesen.has(k.id) ? ".f-" + KAPITEL_BILD[k.id][0] : ""}`))),
    h("div.felder", {}, dran ? kachel(dran, true) : null, KAPITEL.filter((k) => k !== dran).map((k) => kachel(k, false))),
    h("div.alterbox", {}, derAlte(), h("div.sprech", {}, h("b", { text: "Mein Rat: " }), "Ein Kapitel lesen, die passende Übung machen, dann spielen. Am Tisch melde ich mich mit Tipps.")),
  ].filter(Boolean));
}
const passendesThema = (kapId) => ({ karten: "augen", spielarten: "trumpf", bedienen: "bedienen", reizen: "reizwert", abrechnen: "spielwert", taktik: "alles", tisch: "stich", woerter: "alles" })[kapId] ?? "alles";

/* ================================================================ Üben */
const THEMA_BILD = { augen: ["herz", "11"], trumpf: ["kreuz", "B"], stich: ["karo", "A"], bedienen: ["orange", "pik"], spitzen: ["minze", "kreuz"], reizwert: ["lila", "24"], spielwert: ["pik", "×"], alles: ["pink", "?"] };
const STERN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6.100 6.600.900-4.800 4.700 1.200 6.700L12 17.700l-5.900 3.200 1.200-6.700L2.500 9.500l6.600-.9z"/></svg>';
const sterne = (n) => h("span.sterne", { role: "img", "aria-label": `Bestes Ergebnis ${n} von 10` }, [5, 8, 10].map((ab) => h(`i${n >= ab ? ".an" : ""}`, { html: STERN })));
function uebenAnsicht(themaId = null) {
  const beste = speicher.lies("beste", {});
  if (themaId === "raetsel") return raetselAnsicht();
  if (themaId) return quiz(THEMEN.find((t) => t.id === themaId));
  inhalt.replaceChildren(
    h("h2.seitentitel", { text: "Üben" }),
    h("p.untertitel", { text: "Je zehn Aufgaben. Drei Sterne gibt es nur für zehn von zehn." }),
    h("button.raetselkarte", { type: "button", onclick: () => zeige("ueben", "raetsel") },
      h("span.rk-karten", { "aria-hidden": "true" }, ["kreuz-4", "herz-7", "pik-5"].map((id) => { const [farbe, r] = id.split("-"); return karteElement(ALLE_KARTEN.find((k) => k.farbe === farbe && k.rang === +r)); })),
      h("span.rk-text", {}, h("b", { text: "Endspiel-Rätsel" }), h("span", { text: `Alle Karten offen, nur eine gewinnt. Welche? ${zaehler("raetsel") ? `Schon ${zaehler("raetsel")} gelöst.` : ""}` }))),
    h("div.streifen", {}, THEMEN.map((t) => h(`button.streif.f-${THEMA_BILD[t.id][0]}`, { type: "button", onclick: () => zeige("ueben", t.id) },
      zeichen(THEMA_BILD[t.id][1]), h("span.st-text", {}, h("h3", { text: t.titel }), h("p", { text: t.text })), sterne(beste[t.id] ?? 0)))),
  );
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
  const weiter = h("button.knopf.primaer.breit", { type: "button", text: "Weiter", hidden: true });
  inhalt.replaceChildren(zurueckKnopf("Übungen", () => zeige("ueben")), h("h2.seitentitel", { text: thema.titel }),
    h("div.quiz", {}, zaehlerEl, balken, frageEl, stichEl, platz, antworten, erkl, weiter));
  const lebt = () => aktuellerTab === "ueben" && inhalt.contains(frageEl);
  const serieEl = h("span.serie");
  const zeigeZaehler = (r) => { zaehlerEl.replaceChildren(h("span", { text: `Aufgabe ${r + 1} von ${runden}` }), serieEl, h("span", { text: `${richtig} richtig` })); serieEl.textContent = serie >= 3 ? `${serie} in Folge` : ""; };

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
        platz.replaceChildren(...a.karten.map((k) => { const el = karteElement(k, { tag: "button" }); el.type = "button"; el.classList.add("neu"); el.onclick = debounced(() => loese(k.id)); return el; }));
      } else {
        platz.replaceChildren(...a.karten.map((k) => { const el = karteElement(k); el.classList.add("neu"); return el; }));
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
    erkl.replaceChildren(derAlte(), h(`div.sprech.${ok ? "gut" : "schlecht"}`, {}, h("b", { text: ok ? "Richtig! " : "Nicht ganz. " }), a.erklaerung));
    zeigeZaehler(r);
    if (ok && serie >= 3) { serieEl.classList.remove("heiss"); void serieEl.offsetWidth; serieEl.classList.add("heiss"); }
    weiter.hidden = false;
    weiter.textContent = r + 1 === runden ? "Ergebnis" : "Weiter";
    const w = await new Promise((loese) => { weiter.onclick = () => loese(true); });
    if (!w || !lebt()) return;
  }
  const beste = speicher.lies("beste", {});
  const neuerRekord = beste[thema.id] == null || richtig > beste[thema.id];
  if (neuerRekord) { beste[thema.id] = richtig; speicher.schreib("beste", beste); }
  if (richtig === runden) { verleihe("zehn-von-zehn"); gibXp(30, "Bonus"); konfetti(); klang.sieg(); }
  else if (richtig >= 8) klang.richtig();
  inhalt.replaceChildren(zurueckKnopf("Übungen", () => zeige("ueben")), h("h2.seitentitel", { text: thema.titel }),
    h("div.box", {}, h("div.ergebnis-sterne", {}, sterne(richtig)), h("h3", { text: `${richtig} von ${runden} richtig`, style: { textAlign: "center" } }),
      h("p", { style: { textAlign: "center" }, text: richtig === runden ? "Perfekt – das sitzt! Drei Sterne." : richtig >= 8 ? "Stark! Noch eine Runde für den dritten Stern." : richtig >= 5 ? "Gut dabei. Schau noch einmal ins Kapitel, dann klappt der Rest." : "Noch wackelig – lies das passende Kapitel und versuch es gleich noch mal." }),
      neuerRekord ? h("p.hinweis", { style: { textAlign: "center" }, text: "Neue Bestleistung" }) : null),
    h("div.knopfreihe", { style: { marginTop: "14px" } },
      h("button.knopf.primaer.breit", { type: "button", text: "Noch einmal", onclick: () => zeige("ueben", thema.id) }),
      h("button.knopf.breit", { type: "button", text: "Andere Übung", onclick: () => zeige("ueben") })));
}

/* ================================================================ Endspiel-Rätsel */
function raetselAnsicht() {
  let stufe = speicher.lies("raetselstufe", 1), serie = 0;
  const platz = h("div.raetsel");
  const stufen = h("div.segment", { role: "group", "aria-label": "Schwierigkeit" });
  const zeichneStufen = () => stufen.replaceChildren(...[[1, "3 Karten"], [2, "4 Karten"], [3, "5 Karten"]].map(([w, t]) => h(`button${w === stufe ? ".aktiv" : ""}`, { type: "button", "aria-pressed": String(w === stufe), text: t, onclick: () => { stufe = w; speicher.schreib("raetselstufe", w); zeichneStufen(); neu(); } })));
  inhalt.replaceChildren(zurueckKnopf("Übungen", () => zeige("ueben")), h("h2.seitentitel", { text: "Endspiel-Rätsel" }), stufen, platz);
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
      h("div.rgegner", {}, [1, 2].map((p) => h("div", {}, h("b", { text: NAMEN[p] }), h("span", { text: r.allein === 0 ? "Gegner" : p === r.allein ? "Alleinspieler" : "dein Partner" }), h("div.kartenreihe.rk", {}, hand(p).map((k) => karteElement(k)))))),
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
      loesung.replaceChildren(h(`div.zettel.urteil.${ok ? "stark" : "schwach"}`, {},
        h("b", { text: ok ? `Richtig!${serie > 1 ? ` ${serie} in Folge.` : ""}` : `Nein, ${kartenName(werte[0].karte)} war es.` }),
        h("p", { text: `Bestes Spiel nach ${kartenName(werte[0].karte)}: ${satz(werte[0].karte)}` }), ok ? null : h("p", { text: `Nach ${kartenName(k)}: ${satz(k)}` }),
        h("div.chancen", {}, werte.map((w) => h(`div.chance${w.karte.id === k.id ? ".mein" : ""}`, {}, h("span", { text: kartenName(w.karte) }), h("span.cbalken", {}, h("i", { style: { width: `${Math.round(100 * w.augen / r.summe)}%` } })), h("b", { text: `${w.augen} Augen` }))))),
        h("button.knopf.primaer.breit", { type: "button", text: "Nächstes Rätsel", onclick: neu }));
      loesung.lastChild.scrollIntoView({ block: "end", behavior: "smooth" });
    }
    window.scrollTo(0, 0);
  }
  neu();
}

/* ================================================================ Spielen */
function spielenAnsicht() {
  if (laufendesSpiel) laufendesSpiel.stop();
  const wurzel = h("div");
  inhalt.replaceChildren(wurzel);
  laufendesSpiel = new SkatSpiel(wurzel, {
    einstellungen,
    liste: speicher.lies("liste", []),
    infoPlatz,
    aufAenderung: (l) => speicher.schreib("liste", l),
  });
  laufendesSpiel.start().catch((err) => { console.error(err); speicher.schreib("laufend", null); toast("Fehler im Spiel – neues Spiel wird begonnen", "warn"); if (aktuellerTab === "spielen") spielenAnsicht(); });
}

/* ================================================================ Erfolge */
function erfolgeAnsicht() {
  const liste = speicher.lies("liste", []);
  const f = fortschritt();
  const r = rang(f.xp);
  const summe = [0, 0, 0];
  for (const z of liste) z.punkte.forEach((x, i) => (summe[i] += x));
  const fmt = (x) => (x ? h(`span.${x > 0 ? "plus" : "minus"}`, { text: x > 0 ? `+${x}` : String(x) }) : "–");
  const zeilen = liste.map((z) => h("tr", {}, h("td", { text: String(z.nr) }),
    h("td", {}, z.alleinspieler == null ? "" : `${NAMEN[z.alleinspieler]}: `, z.spiel, z.gewonnen === false ? h("span.marke", { text: "verloren" }) : null),
    ...z.punkte.map((x) => h("td.zahl", {}, fmt(x)))));
  const eigene = liste.filter((z) => z.alleinspieler === 0);
  const gegen = liste.filter((z) => z.alleinspieler != null && z.alleinspieler !== 0);
  const verteidigt = gegen.filter((z) => z.gewonnen === false).length;
  const rangIdx = RAENGE.findIndex((x) => x.name === r.name) + 1;
  inhalt.replaceChildren(...[
    h("h2.seitentitel", { text: "Deine Erfolge" }),
    h("div.rangkarte.f-lila", {}, h("span.kz", { "aria-hidden": "true", text: String(rangIdx) }),
      h("div", {}, h("h3", { text: r.name }), h("p.hinweis", { text: r.text }),
        h("div.xpbalken", {}, h("i", { style: { width: `${Math.round(r.anteil * 100)}%` } })),
        h("p.hinweis", { text: r.naechster ? `${f.xp} Erfahrung · noch ${r.naechster.ab - f.xp} bis „${r.naechster.name}“` : `${f.xp} Erfahrung · höchster Rang erreicht` }))),
    h("div.box", {}, h("h3", { text: `Abzeichen (${f.abzeichen.length} von ${ABZEICHEN.length})` }),
      h("div.abzeichenraster", {}, ABZEICHEN.map((a) => h(`div.abzeichen${f.abzeichen.includes(a.id) ? "" : ".offen"}`, { title: a.text }, medaille(a.icon), h("b", { text: a.name }), h("span", { text: a.text }))))),
    liste.length ? bilanz(liste, eigene, gegen, verteidigt) : null,
    h("h2.seitentitel", { style: { marginTop: "26px", fontSize: "1.6rem" }, text: "Punkteliste" }),
    h("p.untertitel", { text: liste.length ? `${liste.length} Spiel${liste.length > 1 ? "e" : ""} · gewonnen zählt den Spielwert, verloren das Doppelte als Minus.` : "Noch keine Spiele. Geh auf „Spielen“ und reize mit!" }),
    liste.length ? h("div.tafel", {}, h("div.tabellenrahmen", {}, h("table.liste", {},
      h("thead", {}, h("tr", {}, h("th", { text: "Nr." }), h("th", { text: "Spiel" }), ...NAMEN.map((n) => h("th.zahl", { text: n })))),
      h("tbody", {}, zeilen.reverse().slice(0, 50)),
      h("tfoot", {}, h("tr", {}, h("td"), h("td", { text: "Summe" }), ...summe.map((x) => h("td.zahl", { text: String(x) }))))))) : null,
    liste.length ? h("div.knopfreihe", { style: { marginTop: "14px" } }, h("button.knopf.breit.leise", { type: "button", text: "Punkteliste neu beginnen", onclick: () => {
      if (confirm("Punkteliste wirklich löschen und neu beginnen? Rang und Abzeichen bleiben.")) { speicher.schreib("liste", []); zeige("liste"); }
    } })) : null,
  ].filter(Boolean));
}

/** Bilanz: wie gut spielst du welche Spiele, wie stark sind deine Züge? */
function bilanz(liste, eigene, gegen, verteidigt) {
  const quote = (z) => `${z.filter((x) => x.gewonnen).length} von ${z.length}`;
  const artVon = (z) => z.art ?? (/^Grand/.test(z.spiel) ? "grand" : /^Null/.test(z.spiel) ? "null" : "farbe");
  const reihen = [["Farbspiele", "farbe"], ["Grand", "grand"], ["Null", "null"]].map(([n, art]) => [n, eigene.filter((z) => artVon(z) === art)]).filter(([, z]) => z.length);
  const mitZuegen = liste.filter((z) => z.zuege).slice(-20);
  const stark = mitZuegen.reduce((a, z) => a + z.zuege[0], 0), alle = mitZuegen.reduce((a, z) => a + z.zuege[1], 0);
  return h("div.box", {}, h("h3", { text: "Deine Bilanz" }), h("table", {}, h("tbody", {},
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
  toast("Stand gesichert – die Datei liegt bei deinen Downloads", "gut", 3000);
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
  const zeile = (titel, text, el) => h(`div.einstellung${el.childElementCount > 3 ? ".breit" : ""}`, {}, h("div.label", {}, h("b", { text: titel }), h("span", { text })), el);
  const hinter = h("div.dialog-hintergrund");
  const schliessen = () => { hinter.remove(); if (aktuellerTab === "spielen") spielenAnsicht(); };
  hinter.onclick = (e) => { if (e.target === hinter) schliessen(); };
  hinter.append(h("div.dialog", { role: "dialog", "aria-modal": "true" },
    h("h2", { text: "Einstellungen" }),
    zeile("Lernhilfe", "Erklärungen beim Spielen, erlaubte Karten, Tipp, Zug zurück", segment("hilfe", [{ wert: "voll", text: "Voll" }, { wert: "wenig", text: "Wenig" }, { wert: "keine", text: "Keine" }])),
    zeile("Gegner", "Lena reizt mutig, Max vorsichtig. Ab „Stark“ schließen sie aus Reizen und Fehlfarben auf deine Karten.", segment("staerke", [{ wert: 1, text: "Leicht" }, { wert: 2, text: "Mittel" }, { wert: 3, text: "Stark" }, { wert: 4, text: "Meister" }])),
    zeile("Karte spielen", "Zweimal antippen (sicher) oder sofort beim ersten Tipp", segment("direkt", [{ wert: false, text: "Zweimal" }, { wert: true, text: "Sofort" }])),
    zeile("Töne", "Karten, Stiche, Fanfare", segment("ton", [{ wert: true, text: "An" }, { wert: false, text: "Aus" }], { lies: istTonAn, setze: (w) => { setzeTon(w); if (w) klang.tipp(); } })),
    zeile("Ramsch", "Wenn alle passen: Ramsch (Hausregel) statt neu geben", segment("ramsch", [{ wert: false, text: "Aus" }, { wert: true, text: "An" }])),
    zeile("Kontra / Re", "Gegner können das Spiel verdoppeln (Hausregel)", segment("kontra", [{ wert: false, text: "Aus" }, { wert: true, text: "An" }])),
    h("p.hinweis", { style: { marginTop: "12px" }, text: "Dein laufendes Spiel wird auf diesem Gerät gemerkt und geht nach dem Schließen an derselben Stelle weiter. Punkteliste, Rang und Abzeichen bleiben erhalten." }),
    aktuellerTab === "spielen" ? h("div.knopfreihe", { style: { marginTop: "10px" } }, h("button.knopf.breit.leise", { type: "button", text: "Dieses Spiel abbrechen und neu geben", onclick: () => {
      if (confirm("Das laufende Spiel abbrechen? Es wird nicht gewertet, die Karten werden neu gegeben.")) { if (laufendesSpiel) { laufendesSpiel.stop(); laufendesSpiel = null; } speicher.schreib("laufend", null); schliessen(); }
    } })) : null,
    h("div.knopfreihe.zwei", { style: { marginTop: "10px" } }, h("button.knopf.leise", { type: "button", text: "Stand sichern", onclick: sichern }),
      h("label.knopf.leise", {}, "Stand einlesen", h("input", { type: "file", accept: "application/json,.json", hidden: true, onchange: (e) => { if (e.target.files[0]) wiederherstellen(e.target.files[0]); } }))),
    h("div.knopfreihe", { style: { marginTop: "14px" } }, h("button.knopf.primaer.breit", { type: "button", text: "Fertig", onclick: schliessen })),
  ));
  document.body.append(hinter);
}
document.getElementById("einstellungen-knopf").onclick = einstellungenDialog;

/* ================================================================ Start */
zeige(speicher.lies("tab", "lernen"));
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
