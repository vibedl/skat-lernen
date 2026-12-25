// Spielt die App in vielen Bildschirmgrößen gleichzeitig in echtem Chrome durch und meldet Überlagerungen.
// Aufruf: node werkzeug/groessen_test.mjs [Sekunden je Größe] [Ordner für Bilder]. Liefert die Dateien selbst aus; andere Seite: SKAT_URL=…
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { createServer } from "node:http";
import { extname } from "node:path";
const { chromium } = createRequire(new URL("../../../tools/playwright-cli/package.json", import.meta.url))("playwright-core");
const sek = Number(process.argv[2] ?? 45), ordner = process.argv[3];
const WURZEL = new URL("../", import.meta.url), TYP = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webmanifest": "application/json" };
const server = createServer((q, a) => { const d = new URL("." + (q.url.split("?")[0] === "/" ? "/index.html" : q.url.split("?")[0]), WURZEL); if (!d.href.startsWith(WURZEL.href) || !existsSync(d)) return a.writeHead(404).end(); a.writeHead(200, { "content-type": TYP[extname(d.pathname)] ?? "text/plain" }).end(readFileSync(d)); });
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = process.env.SKAT_URL ?? `http://127.0.0.1:${server.address().port}/`;
const GROESSEN = (process.env.GROESSEN ?? "390x844,375x812,412x915,360x640,320x568,375x553,844x390,667x375,768x1024,1280x800").split(",").map((g) => g.split("x").map(Number));
const test = readFileSync(new URL("./tischtest.js", import.meta.url), "utf8");
const browser = await chromium.launch({ channel: "chrome" });
await Promise.all(GROESSEN.map(async ([width, height]) => {
  const seite = await (await browser.newContext({ viewport: { width, height }, hasTouch: width < 1000, serviceWorkers: "block" })).newPage();
  const fehler = []; seite.on("pageerror", (e) => fehler.push(e.message)); seite.on("console", (m) => m.type() === "error" && fehler.push(m.text()));
  await seite.addInitScript(() => { if (!localStorage.getItem("skat-lernen:tab")) localStorage.setItem("skat-lernen:tab", '"spielen"'); });
  if (process.env.EINST) await seite.addInitScript((x) => localStorage.setItem("skat-lernen:einstellungen", x), process.env.EINST);
  await seite.goto(url); await seite.evaluate(test);
  const passen = process.env.PASSEN ?? 0.45;
  const r = await seite.evaluate(({ max, passen }) => tischtest({ spiele: 9, max, passen }), { max: sek * 1000, passen: +passen });
  if (ordner) await seite.screenshot({ path: `${ordner}/${width}x${height}.png` });
  console.log(JSON.stringify({ ...r, fehler }));
}));
await browser.close(); server.close();
