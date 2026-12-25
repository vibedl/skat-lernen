// Aufträge an den Computerspieler: denke("karte", {…}) → Promise. Nutzt einen Web Worker, sonst rechnet die Seite selbst.
let arbeiter = null, versucht = false, nr = 0;
const offen = new Map();
function hole() {
  if (versucht) return arbeiter;
  versucht = true;
  try {
    arbeiter = new Worker(new URL("./denker-worker.js", import.meta.url), { type: "module" });
    arbeiter.onmessage = (e) => { const o = offen.get(e.data.nr); if (!o) return; offen.delete(e.data.nr); if (e.data.fehler) o.schief(new Error(e.data.fehler)); else o.gut(e.data.wert); };
    // Kann der Browser keine Modul-Worker, alles Offene direkt rechnen
    arbeiter.onerror = () => { arbeiter = null; for (const o of offen.values()) direkt(o.art, o.daten).then(o.gut, o.schief); offen.clear(); };
  } catch { arbeiter = null; }
  return arbeiter;
}
const direkt = async (art, daten) => (await import("./denker-aufgaben.js")).aufgabe(art, daten);
export function denke(art, daten) {
  const a = hole();
  if (!a) return direkt(art, daten);
  return new Promise((gut, schief) => { const n = ++nr; offen.set(n, { gut, schief, art, daten }); a.postMessage({ nr: n, art, daten }); });
}
