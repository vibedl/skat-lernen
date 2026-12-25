// Kartenbewegungen: austeilen, ausspielen, wenden, einsammeln, Zahlen hochzählen.
// Bewegt werden Kopien über dem Tisch, das Spiel selbst wartet nie darauf. Wer im System „Bewegung reduzieren“ gewählt hat, sieht nichts davon.
import { h } from "./ui.js";

export const ruhig = () => matchMedia("(prefers-reduced-motion: reduce)").matches || document.hidden;
const SANFT = "cubic-bezier(.2,.8,.25,1)";
const mitte = (r) => [r.left + r.width / 2, r.top + r.height / 2];

function kopie(el, r) {
  const k = el.cloneNode(true);
  k.removeAttribute("id"); k.style.setProperty("--kw", `${r.width}px`); k.style.visibility = "visible";
  return k;
}
function buehne(r, ...kinder) {
  const b = h("div.flug", { "aria-hidden": "true", style: { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` } }, ...kinder);
  document.body.append(b);
  return b;
}

/** Karte el (liegt schon am Ziel) von der Stelle „von“ hereinfliegen lassen; wenden = kommt verdeckt und dreht sich im Flug. */
export function flieg(el, von, { wenden = false, dauer = wenden ? 540 : 380 } = {}) {
  if (!von?.width || ruhig()) return;
  const r = el.getBoundingClientRect();
  if (!r.width) return;
  const [vx, vy] = mitte(von), [nx, ny] = mitte(r), s = Math.min(1.3, von.width / r.width);
  const b = buehne(r, kopie(el, r), wenden ? h("div.karte.rueckseite", { style: { width: `${r.width}px`, height: `${r.height}px` } }) : null);
  b.style.setProperty("--kw", `${r.width}px`);
  el.style.visibility = "hidden";
  const dreh = wenden ? " rotateY(180deg)" : "", schief = Math.max(-9, Math.min(9, (nx - vx) / 22));
  b.animate([{ transform: `perspective(700px) translate(${vx - nx}px, ${vy - ny}px) rotate(${-schief}deg) scale(${s})${dreh}` }, { transform: `perspective(700px) translate(0, 0) rotate(0) scale(1)${wenden ? " rotateY(0deg)" : ""}` }], { duration: dauer, easing: wenden ? "cubic-bezier(.4,.1,.3,1)" : SANFT })
    .finished.catch(() => {}).finally(() => { b.remove(); el.style.visibility = ""; });
}

/** Die Karten eines Stichs zum Gewinner ziehen. */
export function sammle(karten, ziel) {
  if (!ziel?.width || ruhig()) return;
  const [zx, zy] = mitte(ziel);
  karten.forEach((el, i) => {
    const r = el.getBoundingClientRect(); if (!r.width) return;
    const [x, y] = mitte(r), b = buehne(r, kopie(el, r));
    el.style.visibility = "hidden";
    b.animate([{ transform: "none", opacity: 1 }, { opacity: 1, offset: 0.7 }, { transform: `translate(${zx - x}px, ${zy - y}px) rotate(${(i - 1) * 14}deg) scale(.22)`, opacity: 0 }], { duration: 420, delay: i * 40, easing: "cubic-bezier(.5,0,.6,1)", fill: "both" })
      .finished.catch(() => {}).finally(() => b.remove());
  });
}

/** Neue Hand: Karte für Karte aus der Tischmitte. */
export function teileAus(karten) {
  if (ruhig()) return;
  const x = innerWidth / 2, y = innerHeight * 0.34;
  karten.forEach((el, i) => { const [kx, ky] = mitte(el.getBoundingClientRect()); el.animate([{ transform: `translate(${x - kx}px, ${y - ky}px) rotate(${(i - 5) * 5}deg) scale(.7)`, opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: "none", opacity: 1 }], { duration: 420, delay: i * 45, easing: SANFT, fill: "backwards" }); });
}

/** Karten, die nach dem Neuzeichnen woanders liegen, dorthin gleiten lassen. alt: Map Karten-id → frühere Lage. */
export function gleite(karten, alt) {
  if (!alt.size || ruhig()) return;
  karten.map((el) => [el, alt.get(el.dataset.id), el.getBoundingClientRect()]).forEach(([el, a, n]) => {
    if (!a || !a.width) return;
    const dx = a.left - n.left, dy = a.top - n.top;
    if (Math.abs(dx) + Math.abs(dy) > 1) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }], { duration: 200, easing: SANFT, composite: "add" });
  });
}

/** Aufdecken: Karte dreht sich an Ort und Stelle um. */
export function decktAuf(karten) {
  if (ruhig()) return;
  karten.forEach((el, i) => { const r = el.getBoundingClientRect(); if (r.width) { const b = buehne(r, kopie(el, r), h("div.karte.rueckseite", { style: { width: `${r.width}px`, height: `${r.height}px` } })); b.style.setProperty("--kw", `${r.width}px`); el.style.visibility = "hidden"; b.animate([{ transform: "perspective(700px) rotateY(180deg)" }, { transform: "perspective(700px) rotateY(0deg)" }], { duration: 480, delay: 120 + i * 140, easing: "ease-in-out", fill: "both" }).finished.catch(() => {}).finally(() => { b.remove(); el.style.visibility = ""; }); } });
}

/** Zahl kurz aufspringen lassen, wenn sie sich ändert. */
export function hupf(el) { if (!ruhig()) el.animate([{ transform: "scale(1)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }], { duration: 360, easing: "ease-out" }); }
/** Von 0 auf den Endwert zählen; der Endwert steht schon im Text. */
export function zaehleHoch(el, wert, dauer = 700) {
  if (ruhig()) return;
  const text = el.textContent, t0 = performance.now(), z = Math.sign(wert) < 0 ? "−" : "+";
  const schritt = (t) => { const x = Math.min(1, (t - t0) / dauer); el.textContent = x >= 1 ? text : `${z}${Math.round(Math.abs(wert) * (1 - (1 - x) ** 3))}`; if (x < 1 && el.isConnected) requestAnimationFrame(schritt); else el.textContent = text; };
  requestAnimationFrame(schritt);
}
/** Seite oder Kasten weich einblenden. */
export const erscheine = (el, dy = 10) => { if (!ruhig()) el.animate([{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: "none" }], { duration: 240, easing: SANFT }); };
