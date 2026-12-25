// Im Browser ausführen (Konsole): spielt automatisch und misst, ob sich am Tisch etwas überlagert oder abgeschnitten ist.
// await tischtest({ spiele: 1, max: 40000 }) – Zeitraffer über verkürzte Pausen.
window.tischtest = async ({ spiele = 1, max = 40000, passen = 0.3, rueckblick = true } = {}) => {
  const echt = window._echt ??= window.setTimeout.bind(window);
  window.setTimeout = (f, ms, ...a) => echt(f, (ms ?? 0) * 0.12, ...a);
  const warte = (ms) => new Promise((r) => echt(r, ms)), T = performance.now(), funde = new Map(), arten = new Set(), q = (s) => document.querySelector(s);
  const box = (s) => { const e = q(s); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width && r.height ? r : null; };
  const melde = (t) => funde.set(t, (funde.get(t) ?? 0) + 1);
  const messe = () => {
    const ph = q(".tisch")?.dataset.phase, reihe = [".kopf", ".gegnerreihe", ".tisch > .status", ".mitte-rahmen", ".leiste", ".hand-bereich", ".tabs"].map((s) => [s, box(s)]).filter((x) => x[1]);
    for (let i = 1; i < reihe.length; i++) for (let j = 0; j < i; j++) { const a = reihe[i][1], b = reihe[j][1]; if (Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1) melde(`${ph}: ${reihe[i][0]} über ${reihe[j][0]}`); }
    for (const [n, r] of reihe) if (r.bottom > innerHeight + 1) melde(`${ph}: ${n} unter dem Schirmrand`);
    if (document.documentElement.scrollWidth > innerWidth + 1) melde(`${ph}: Seite breiter als Schirm`);
    const kinder = [...(q(".mitte")?.children ?? [])].map((e) => [e.className, e.getBoundingClientRect()]).filter((x) => x[1].height);
    for (let i = 1; i < kinder.length; i++) for (let j = 0; j < i; j++) { const a = kinder[i][1], b = kinder[j][1]; if (Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1) melde(`${ph}: ${kinder[i][0]} über ${kinder[j][0]}`); }
    document.querySelectorAll(".tisch .knopf, .gname, .rolle, .status, .itext, .waage span, .spielkachel, .spielkachel *, .sprech, .hand-info, .frage, .chance span:first-child, .chance b, .rw").forEach((e) => { if (e.offsetParent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline") melde(`${ph}: Text zu breit „${e.textContent.slice(0, 40)}“`); });
    document.querySelectorAll(".hand .karte:not(.austeilen)").forEach((e) => { const r = e.getBoundingClientRect(); if (r.left < -1 || r.right > innerWidth + 1) melde(`${ph}: Handkarte über den Rand`); const t = box(".tabs"); if ((t && t.width > innerWidth / 2 && r.bottom > t.top + 1) || r.bottom > innerHeight + 1) melde(`${ph}: Handkarte in Tabs`); });
    const l = box(".leiste"); if (l && innerHeight >= 480) document.querySelectorAll(".hand .karte").forEach((e) => { if (!e.getAnimations().length && e.getBoundingClientRect().top < l.bottom - 1) melde(`${ph}: Handkarte über Knopfleiste`); });
  };
  const tippDa = () => { const l = q(".lernhilfe:has(.sprech)"), m = q(".mitte"); if (!l || !m) return; const a = l.getBoundingClientRect(), b = m.getBoundingClientRect(); tipps++; if (a.bottom > b.bottom + 2) { versteckt++; schlimm = Math.max(schlimm, Math.round(a.bottom - b.bottom)); } };
  let tipps = 0, versteckt = 0, schlimm = 0;
  const knopf = (t) => [...document.querySelectorAll(".tisch button.knopf")].find((b) => b.textContent.startsWith(t) && !b.disabled);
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
    if (knopf("Passe")) { (Math.random() < passen ? knopf("Passe") : [...document.querySelectorAll(".wahlraster .knopf")][0]).click(); continue; }
    if (q(".wahlraster.drei")) { const b = [...document.querySelectorAll(".wahlraster.drei .knopf")]; b[Math.floor(Math.random() * b.length)].click(); continue; }
    if (/drückst/.test(q(".frage")?.textContent ?? "")) { if ((k = knopf("Diese zwei"))) { k.click(); continue; } if (!q(".hand .tipp")) { (knopf("Tipp") ?? q(".hand button")).click(); await warte(300); } const x = [...document.querySelectorAll(".hand button.karte:not(.gewaehlt)")]; (x.find((e) => e.classList.contains("tipp")) ?? x.at(-1))?.click(); await warte(300); continue; }
    if ((k = knopf("Karte spielen"))) { k.click(); zuege++; await warte(60); continue; }
    if (q(".leiste .primaer") && q(".hand .spielbar")) { tippDa(); if (Math.random() < 0.3 && !q(".hand .tipp") && knopf("Tipp")) { knopf("Tipp").click(); await warte(700); messe(); } (q(".hand .spielbar.tipp") ?? q(".hand .spielbar"))?.click(); await warte(270); }
    // Ohne Lernhilfe sind erlaubte Karten nicht markiert: irgendeine wählbare antippen, verbotene lehnt die App ab
    else if (q(".tisch")?.dataset.phase === "spiel" && !q(".hand .spielbar")) { const x = [...document.querySelectorAll(".hand button.karte:not([disabled])")]; if (x.length) { const vor = x.length; x[Math.floor(Math.random() * vor)].click(); await warte(270); if (document.querySelectorAll(".hand .karte").length < vor) zuege++; } }
  }
  window.setTimeout = echt;
  return { groesse: `${innerWidth}×${innerHeight}`, spiele: fertig, zuege, tippSichtbar: `${tipps - versteckt} von ${tipps}, höchstens ${schlimm} px verdeckt`, arten: [...arten], funde: [...funde], sek: Math.round((performance.now() - T) / 1000) };
};
