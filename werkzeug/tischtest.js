// Im Browser ausführen (Konsole): spielt automatisch und misst, ob sich am Tisch etwas überlagert oder abgeschnitten ist.
// await tischtest({ spiele: 1, max: 40000 }) – Zeitraffer über verkürzte Pausen.
window.tischtest = async ({ spiele = 1, max = 40000, passen = 0.3, rueckblick = true } = {}) => {
  const echt = window._echt ??= window.setTimeout.bind(window);
  window.setTimeout = (f, ms, ...a) => echt(f, (ms ?? 0) * 0.12, ...a);
  const warte = (ms) => new Promise((r) => echt(r, ms)), T = performance.now(), funde = new Map(), arten = new Set(), q = (s) => document.querySelector(s);
  const box = (s) => { const e = q(s); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width && r.height ? r : null; };
  const sichtbar = (s) => { const e = q(s); return e && getComputedStyle(e).visibility !== "hidden" && e.textContent.trim() ? box(s) : null; };
  const melde = (t) => funde.set(t, (funde.get(t) ?? 0) + 1);
  const messe = () => {
    const ph = q(".tisch")?.dataset.phase, reihe = [".tischkopf", ".stand", ".mitte", ".status", ".tippplatz", ".hand", ".leiste"].map((s) => [s, sichtbar(s)]).filter((x) => x[1]);
    for (let i = 1; i < reihe.length; i++) for (let j = 0; j < i; j++) { const a = reihe[i][1], b = reihe[j][1]; if (Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1) melde(`${ph}: ${reihe[i][0]} über ${reihe[j][0]}`); }
    for (const [n, r] of reihe) if (r.bottom > innerHeight + 1) melde(`${ph}: ${n} unter dem Schirmrand`);
    if (document.documentElement.scrollWidth > innerWidth + 1) melde(`${ph}: Seite breiter als Schirm`);
    const kinder = [...(q(".mitte")?.children ?? [])].map((e) => [e.className, e.getBoundingClientRect()]).filter((x) => x[1].height);
    for (let i = 1; i < kinder.length; i++) for (let j = 0; j < i; j++) { const a = kinder[i][1], b = kinder[j][1]; if (Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1) melde(`${ph}: ${kinder[i][0]} über ${kinder[j][0]}`); }
    document.querySelectorAll(".tisch .knopf, .titel, .titel *, .stand, .stand span, .stand small, .stand b, .status, .status *, .reizstand *, .wahlzeile, .wahlzeile *, .tippkarte, .tippkopf b, .frage, .chance span:first-child, .chance b, .pname").forEach((e) => { if (e.offsetParent && !e.closest(".pbild") && !e.getAnimations({ subtree: true }).length && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline") melde(`${ph}: Text zu breit „${e.textContent.slice(0, 40)}“`); });
    document.querySelectorAll(".hand .karte").forEach((e) => { if (e.getAnimations().length) return; const r = e.getBoundingClientRect(); if (r.left < -1 || r.right > innerWidth + 1) melde(`${ph}: Handkarte über den Rand`); if (r.bottom > innerHeight + 1) melde(`${ph}: Handkarte unter dem Rand`); const l = sichtbar(".leiste"); if (l && r.bottom > l.top + 1 && r.top < l.bottom - 1 && r.right > l.left && r.left < l.right) melde(`${ph}: Handkarte in Knopfleiste`); const t = sichtbar(".tippplatz") ?? sichtbar(".status"); if (t && !e.getAnimations().length && r.top < t.bottom - 1 && r.right > t.left && r.left < t.right && r.bottom > t.top) melde(`${ph}: Handkarte über Hinweis`); });
    const m = q(".mitte"); if (ph === "spiel" && m && !q(".aktionen > *") && m.scrollHeight > m.clientHeight + 1) melde(`spiel: Stich passt nicht in die Mitte (${m.scrollHeight - m.clientHeight} px)`);
    document.querySelectorAll(".hand").forEach((e) => { if (e.getAnimations({ subtree: true }).length) return; const x = [...e.querySelectorAll(".karte")].map((k) => k.getBoundingClientRect().left); for (let i = 1; i < x.length; i++) if (x[i] - x[i - 1] < 19) return melde(`${ph}: Handkarten zu eng (${Math.round(x[i] - x[i - 1])} px)`); });
  };
  // Tipp-Karte: ganz auf dem Schirm, und auf „Warum?“ nur im Notfall innen rollend
  const tippDa = () => { const k = q(".tippkarte"); if (!k) return; const r = k.getBoundingClientRect(); tipps++; if (r.bottom > innerHeight || r.top < 0 || k.scrollHeight > k.clientHeight + 2) melde(`${q(".tisch").dataset.phase}: Tipp-Karte abgeschnitten (${k.scrollHeight - k.clientHeight} px, ${Math.round(r.top)}–${Math.round(r.bottom)})`); const m = k.querySelector(".tippmehr"), roll = m && !m.hidden ? m.scrollHeight - m.clientHeight : 0; if (roll > 2) { versteckt++; schlimm = Math.max(schlimm, roll); } };
  let tipps = 0, versteckt = 0, schlimm = 0;
  const knopf = (t) => [...document.querySelectorAll(".tisch button.knopf")].find((b) => b.textContent.startsWith(t) && !b.disabled && getComputedStyle(b).visibility !== "hidden");
  let fertig = 0, zuege = 0, stand = "";
  while (fertig < spiele && performance.now() - T < max) {
    await warte(60); messe();
    let k;
    if ((k = knopf("Nächstes Spiel"))) {
      stand = q(".abrechnung h2").textContent; arten.add(stand);
      if (rueckblick) { knopf("Rückblick").click(); await warte(80); for (let i = 0; i < 12; i++) { messe(); const w = knopf("Stich für Stich") ?? knopf("Nächster Stich"); if (!w) break; w.click(); await warte(40); } messe(); knopf("Zur Abrechnung")?.click(); await warte(80); }
      fertig++; if (fertig < spiele) knopf("Nächstes Spiel").click(); continue;
    }
    if ((k = knopf("Skat aufnehmen") ?? knopf("Nichts ansagen") ?? knopf("Nein, verdeckt") ?? knopf("Anderes Spiel") ?? knopf("Trotzdem") ?? knopf("Kein Kontra") ?? knopf("Kein Re"))) { k.click(); continue; }
    if (knopf("Passe")) { if (Math.random() < 0.25 && knopf("Tipp")) { knopf("Tipp").click(); await warte(500); tippDa(); messe(); } (Math.random() < passen ? knopf("Passe") : q(".leiste .haupt")).click(); continue; }
    if (q(".wahlzeile")) { const b = [...document.querySelectorAll(".wahlzeile")]; b[Math.floor(Math.random() * b.length)].click(); continue; }
    if (q(".leiste .haupt")?.textContent === "Drücken" || q(".tippkarte .haupt")?.textContent === "Drücken") {
      if (knopf("Tipp") && !q(".tippkarte")) { knopf("Tipp").click(); await warte(500); tippDa(); messe(); }
      if ((k = knopf("Drücken"))) { k.click(); continue; }
      [...document.querySelectorAll(".hand button.karte:not(.gewaehlt)")].at(-1)?.click(); await warte(270); continue;
    }
    if ((k = knopf("Karte spielen"))) { k.click(); zuege++; await warte(60); continue; }
    if (q(".hand button.spielbar")) { if (Math.random() < 0.4 && knopf("Tipp")) { knopf("Tipp").click(); await warte(700); messe(); tippDa(); if (knopf("Warum")) { knopf("Warum").click(); await warte(40); messe(); tippDa(); } if ((k = knopf("Karte spielen"))) { k.click(); zuege++; await warte(60); continue; } } q(".hand .spielbar")?.click(); await warte(270); }
    // Ohne Lernhilfe sind erlaubte Karten nicht markiert: irgendeine wählbare antippen, verbotene lehnt die App ab
    else if (q(".tisch")?.dataset.phase === "spiel" && !q(".hand .spielbar")) { const x = [...document.querySelectorAll(".hand button.karte:not([disabled])")]; if (x.length) { const vor = x.length; x[Math.floor(Math.random() * vor)].click(); await warte(270); if (document.querySelectorAll(".hand .karte").length < vor) zuege++; } }
  }
  window.setTimeout = echt;
  return { groesse: `${innerWidth}×${innerHeight}`, spiele: fertig, zuege, tippGanz: `${tipps - versteckt} von ${tipps}, höchstens ${schlimm} px zu rollen`, arten: [...arten], funde: [...funde], sek: Math.round((performance.now() - T) / 1000) };
};
