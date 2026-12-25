// Bühne: Tischfarbe (flutet bei der Ansage in die Trumpffarbe), der „Alte“ als Trainer mit Pop-up-Tipps, Worterklärungen, Ansage-Stempel.
import { h } from "./ui.js";
import { farbForm } from "./deck.js";
import { erklaere } from "./glossar.js";

const ruhig = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ================================================================ Tischfarbe */
const FORMEN = { kreuz: ["kreuz"], pik: ["pik"], herz: ["herz"], karo: ["karo"], neutral: ["herz", "kreuz", "karo", "pik"], grand: ["kreuz", "pik", "herz", "karo"], null: [], ramsch: ["kreuz", "pik", "herz", "karo"] };
let buehne = null;
const kulisse = (t) => h(`div.kulisse.${FORMEN[t].length === 1 ? "eine" : "vier"}`, { "data-tisch": t, "aria-hidden": "true" }, t === "null" ? h("b.nullzeichen", { text: "0" }) : FORMEN[t].map((f) => h(`span.kform.${f}`, { html: farbForm(f) })));
/** Tischfarbe setzen. von = {x, y}: Die neue Farbe breitet sich von diesem Punkt über den Tisch aus. */
export function tischfarbe(t, von = null) {
  if (!buehne) { buehne = h("div.buehne", { "aria-hidden": "true" }); document.body.prepend(buehne); }
  if (document.body.dataset.tisch === t && buehne.childElementCount) return;
  document.body.dataset.tisch = t;
  leistenfarbe();
  const neu = kulisse(t);
  if (!von || ruhig()) { buehne.replaceChildren(neu); return; }
  neu.classList.add("flut");
  neu.style.setProperty("--fx", `${von.x}px`); neu.style.setProperty("--fy", `${von.y}px`);
  buehne.append(neu);
  setTimeout(() => { if (neu.isConnected) { buehne.replaceChildren(neu); neu.classList.remove("flut"); } }, 1000);
}
/** Farbe der Browser- und Statusleiste passend zur Fläche. */
export function leistenfarbe() {
  const f = { neutral: "#3a1248", kreuz: "#00795a", pik: "#33307f", herz: "#d01c3b", karo: "#1557e6", grand: "#ffc21a", null: "#e6ddf0", ramsch: "#ff8a3d" };
  document.querySelector("meta[name=theme-color]").content = document.body.classList.contains("im-spiel") ? f[document.body.dataset.tisch] ?? f.neutral : "#f4eff8";
}
export const mitteVon = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

/** Großer Stempel mitten auf dem Tisch („Herz!“), kurz sichtbar, blockiert nichts. */
export function stempel(text, farbe = null, ms = 1500) {
  document.querySelectorAll(".stempel").forEach((x) => x.remove());
  const el = h("div.stempel", { "aria-hidden": "true" }, farbe ? h(`span.sform.${farbe}`, { html: farbForm(farbe) }) : null, h("b", { text }));
  document.body.append(el);
  setTimeout(() => el.classList.add("weg"), ms);
  setTimeout(() => el.remove(), ms + 350);
}

/* ================================================================ Der Alte: Trainer */
/** Der Kreuz-Bube, im Skat „der Alte“ genannt. */
export const derAlte = () => h("span.alter", { "aria-hidden": "true", html: `<svg viewBox="0 0 120 124">
  <path d="M8 124c0-24 18-36 52-36s52 12 52 36z" fill="#00805a"/><path d="M42 90l18 17 18-17 9 5-27 28-27-28z" fill="#ffc21a"/><path d="M50 74h20v17q-10 9-20 0z" fill="#eeb48a"/>
  <path d="M34 42h52v20c0 17-10 27-26 27S34 79 34 62z" fill="#ffd3b0"/><path d="M34 44h9v19c0 6-9 4-9-3zM77 44h9v16c0 7-9 9-9 3z" fill="#e9e4f2"/>
  <g class="augen"><circle cx="50" cy="56" r="6.500" fill="#fff"/><circle cx="70" cy="56" r="6.500" fill="#fff"/><circle cx="51.500" cy="56.500" r="3.300" fill="#24103a"/><circle cx="71.500" cy="56.500" r="3.300" fill="#24103a"/></g>
  <path d="M43 46q7-5 13-1M64 45q7-4 13 1" stroke="#e9e4f2" stroke-width="4.500" fill="none" stroke-linecap="round"/><path d="M60 58v9" stroke="#eeb48a" stroke-width="5" stroke-linecap="round"/>
  <path class="bart" d="M60 70c-5-5-15-4-22 5 7 5 16 5 22 1 6 4 15 4 22-1-7-9-17-10-22-5z" fill="#fff"/><path d="M54 80q6 5 12 0" stroke="#c4453a" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M27 43C24 21 40 11 60 11s36 10 33 32z" fill="#00a873"/><rect x="22" y="37" width="76" height="11" rx="5.500" fill="#24103a"/><path class="feder" d="M84 32C84 13 98 2 114 3c3 16-7 31-26 35z" fill="#ffc21a"/>
  <g transform="translate(60 25) scale(.75) translate(-12 -12)" fill="#fff"><path d="M12 2.200a4.700 4.700 0 0 1 4.100 7 4.700 4.700 0 1 1-2.900 8.200c.2 1.900 1 3.300 2.600 4.400H8.200c1.600-1.100 2.400-2.500 2.600-4.400a4.700 4.700 0 1 1-2.900-8.200 4.700 4.700 0 0 1 4.100-7z"/></g></svg>` });

/** Fett gedruckte Skat-Wörter antippbar machen: Die Erklärung poppt direkt am Wort auf. */
export function begriffeVerlinken(el) {
  el.querySelectorAll("b").forEach((b) => {
    if (b.closest("button, h2, h3, .chance, .rhand")) return;
    const e = erklaere(b.textContent);
    if (!e) return;
    const knopf = h("button.begriff", { type: "button", text: b.textContent, "aria-label": `${b.textContent} – Erklärung zeigen` });
    knopf.onclick = (ev) => { ev.stopPropagation(); popup(knopf, e[0], e[1]); };
    b.replaceWith(knopf);
  });
}

let offen = null;
export const popupZu = () => { offen?.(); };
/** Kleine Erklärung, die an einem Element aufpoppt; der nächste Tipp irgendwohin schließt sie. */
export function popup(an, titel, text) {
  offen?.();
  const el = h("div.popup", { role: "dialog", "aria-label": titel }, h("b", { text: titel }), h("p", { text }), h("i.zipfel"));
  document.body.append(el);
  const r = an.getBoundingClientRect(), b = el.getBoundingClientRect(), rand = 12;
  const links = Math.max(rand, Math.min(innerWidth - b.width - rand, r.left + r.width / 2 - b.width / 2));
  const unten = r.top - b.height - 14 < rand;
  el.style.left = `${links}px`; el.style.top = `${unten ? r.bottom + 12 : r.top - b.height - 12}px`;
  el.style.setProperty("--zx", `${Math.max(18, Math.min(b.width - 18, r.left + r.width / 2 - links))}px`);
  el.classList.toggle("unten", unten); el.classList.add("da");
  const taste = (e) => { if (e.key === "Escape") zu(); };
  const zu = () => { offen = null; document.removeEventListener("pointerdown", zu, true); document.removeEventListener("scroll", zu, true); document.removeEventListener("keydown", taste); el.remove(); };
  offen = zu;
  setTimeout(() => { if (offen !== zu) return; document.addEventListener("pointerdown", zu, true); document.addEventListener("scroll", zu, true); document.addEventListener("keydown", taste); }, 50);
}
