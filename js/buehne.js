// Farbe der Statusleiste und kleine Worterklärungen, die beim Antippen erscheinen.
import { h } from "./ui.js";
import { erklaere } from "./glossar.js";

const ic = (d) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const ICON = {
  zurueck: ic('<path d="M15 5l-7 7 7 7"/>'), weiter: ic('<path d="M9 5l7 7-7 7"/>'), menue: ic('<path d="M5 8h14M5 16h14"/>'), x: ic('<path d="M6 6l12 12M18 6L6 18"/>'), ok: ic('<path d="M5 12.500l4.500 4.500L19 7.500"/>'),
};

/** Blatt, das von unten hereinkommt (Menü, Einstellungen, gespielte Karten). inhalt(zu) liefert die Kinder. */
export function blatt(titel, inhalt, { beimSchliessen = () => {} } = {}) {
  const vorher = document.activeElement;
  const zu = () => { if (!hinter.isConnected) return; hinter.remove(); document.removeEventListener("keydown", taste); vorher?.focus?.(); beimSchliessen(); };
  const taste = (e) => { if (e.key === "Escape") zu(); };
  const x = h("button.iconknopf", { type: "button", "aria-label": "Schließen", html: ICON.x, onclick: zu });
  const hinter = h("div.blatt-hintergrund", { onclick: (e) => { if (e.target === hinter) zu(); } }, h("div.blatt", { role: "dialog", "aria-modal": "true", "aria-label": titel }, h("div.blattkopf", {}, h("h2", { text: titel }), x), ...inhalt(zu)));
  document.body.append(hinter); document.addEventListener("keydown", taste); x.focus({ preventScroll: true });
  return zu;
}

/** Farbe der Browser- und Statusleiste: grün am Tisch, sonst weiß. */
export function leistenfarbe() {
  document.querySelector("meta[name=theme-color]").content = document.body.classList.contains("im-spiel") ? "#1d4a3a" : "#ffffff";
}

/** Fett gedruckte Skat-Wörter antippbar machen: Die Erklärung erscheint direkt am Wort. */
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
/** Kleine Erklärung an einem Element; der nächste Tipp irgendwohin schließt sie. */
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
