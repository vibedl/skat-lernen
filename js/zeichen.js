// Gezeichnete Symbole (24 × 24, Linie 1,7, eine leichte Fläche dahinter) und Porträts der Mitspieler.
import { FORM } from "./deck.js";

const klein = (id, x, y, s, rot = false) => `<g transform="translate(${x} ${y}) scale(${s})" class="voll${rot ? " rot" : ""}">${FORM[id]}</g>`;
const zahl = (t, x = 12, y = 13, g = 8) => `<text x="${x}" y="${y}" font-size="${g}">${t}</text>`;
const krone = '<path class="fl" d="M4 17.500L3 8l5 3.500L12 5l4 6.500L21 8l-1 9.500z"/><path d="M4 17.500L3 8l5 3.500L12 5l4 6.500L21 8l-1 9.500zM5 20.500h14"/>';
const blasenform = "M4 4.500h16a1.500 1.500 0 0 1 1.500 1.500v9a1.500 1.500 0 0 1-1.500 1.500h-8L7 20.500v-4H4A1.500 1.500 0 0 1 2.500 15V6A1.500 1.500 0 0 1 4 4.500z";
const blase = `<path class="fl" d="${blasenform}"/><path d="${blasenform}"/>`;
const buch = '<path class="fl" d="M12 6.500C9.800 5 7 4.500 3.500 4.500v13.500c3.500 0 6.300.5 8.500 2 2.200-1.500 5-2 8.500-2V4.500C17 4.500 14.200 5 12 6.500z"/><path d="M12 6.500C9.800 5 7 4.500 3.500 4.500v13.500c3.500 0 6.300.5 8.500 2 2.200-1.500 5-2 8.500-2V4.500C17 4.500 14.200 5 12 6.500zM12 6.500V20"/>';
const pokal = '<path class="fl" d="M7 4h10v6a5 5 0 0 1-10 0z"/><path d="M7 4h10v6a5 5 0 0 1-10 0zM7 5.500H3.800c0 3.200 1.200 5 3.700 5.500M17 5.500h3.200c0 3.200-1.200 5-3.700 5.500M12 15v3.500M8 20.500h8"/>';
const puzzle = '<path class="fl" d="M4 8h4.500a2.300 2.300 0 1 1 4 0H17v4.500a2.300 2.300 0 1 1 0 4V21H4z"/><path d="M4 8h4.500a2.300 2.300 0 1 1 4 0H17v4.500a2.300 2.300 0 1 1 0 4V21H4z"/>';
const trumpf = `${klein("kreuz", 2, 4.5, 0.74)}<path d="M19 2.500v5M16.500 5h5"/>`;
const rechner = '<rect class="fl" x="5" y="3" width="14" height="18" rx="2.500"/><rect x="5" y="3" width="14" height="18" rx="2.500"/><path d="M8.500 7.500h7M8.700 12h.1M12 12h.1M15.300 12h.1M8.700 16.500h.1M12 16.500h3.400"/>';
const legen = '<rect class="fl" x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10H7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1M12 3v12M8.500 11.500L12 15l3.500-3.500"/>';
const faecher = `<rect class="fl" x="9" y="4" width="11" height="16" rx="2" transform="rotate(10 14 12)"/><rect x="9" y="4" width="11" height="16" rx="2" transform="rotate(10 14 12)"/><path d="M8 5.500l-3.600 1a2 2 0 0 0-1.400 2.400l2.800 10a2 2 0 0 0 2.400 1.400"/>${klein("herz", 10.6, 8.4, 0.31, true)}`;
const mischen = '<path d="M3 7h3.500c2 0 3.300 1 4.300 2.600l2.400 4.300c1 1.700 2.300 2.600 4.300 2.600H21M3 16.500h3.500c1.600 0 2.800-.6 3.700-1.700M13.800 8.700C14.700 7.600 15.900 7 17.500 7H21M18.500 4L21.300 7l-2.800 3M18.500 13.500l2.800 3-2.800 3"/>';
const hand = '<path class="fl" d="M6 14V6a2 2 0 0 1 4 0V4a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v6a8 8 0 0 1-8 8h-2c-2.800 0-4.500-.9-6-2.300z"/><path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v6.500M10 10.500V6a2 2 0 0 0-4 0v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.800 0-4.500-.9-6-2.300l-3.600-3.600a2 2 0 0 1 2.800-2.900L7 15"/>';

const Z = {
  // Kapitel und Übungen
  karten: faecher, spielarten: trumpf, trumpf, bedienen: legen, reizen: blase + zahl("18", 12, 13.500, 9), reizwert: blase + zahl("18", 12, 13.500, 9), abrechnen: rechner, spielwert: rechner, woerter: buch, leseratte: buch, alles: mischen, raetsel: puzzle,
  tisch: '<circle class="fl" cx="12" cy="13" r="5"/><circle cx="12" cy="13" r="5"/><circle cx="4" cy="6.500" r="2.200"/><circle cx="20" cy="6.500" r="2.200"/><path d="M8.500 21.500h7"/>',
  taktik: '<circle class="fl" cx="11" cy="13" r="8.500"/><circle cx="11" cy="13" r="8.500"/><circle cx="11" cy="13" r="4.200"/><path d="M11 13l8-8M16.500 4.500L19 2v3h3l-2.500 2.500h-3z"/>',
  augen: '<path class="fl" d="M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z"/><path d="M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  stich: `<rect class="fl" x="7.500" y="3" width="9" height="13" rx="1.800"/><rect x="7.500" y="3" width="9" height="13" rx="1.800"/><path d="M4.500 8v9.500A2.500 2.500 0 0 0 7 20h10a2.500 2.500 0 0 0 2.500-2.500V8"/>${klein("pik", 8.8, 6.1, 0.27)}`,
  spitzen: '<path class="fl" d="M2.500 19.500L9 7l4 7 2.500-4 6 9.500z"/><path d="M2.500 19.500L9 7l4 7 2.500-4 6 9.500zM9 7V3l3.500 1.500L9 6"/>',
  // Abzeichen
  "erstes-spiel": '<path class="fl" d="M6 4c4-2 7 2 12 0v9c-5 2-8-2-12 0z"/><path d="M6 21V4c4-2 7 2 12 0v9c-5 2-8-2-12 0"/>', "erster-sieg": pokal, pokal,
  verteidiger: '<path class="fl" d="M12 2.500l8 3v6c0 5-3.300 8.300-8 10-4.700-1.700-8-5-8-10v-6z"/><path d="M12 2.500l8 3v6c0 5-3.300 8.300-8 10-4.700-1.700-8-5-8-10v-6zM8.500 12l2.500 2.500 4.500-5"/>',
  schneider: '<circle class="fl" cx="6" cy="6.500" r="3"/><circle class="fl" cx="6" cy="17.500" r="3"/><circle cx="6" cy="6.500" r="3"/><circle cx="6" cy="17.500" r="3"/><path d="M8.500 8.200L20.500 17M8.500 15.800L20.500 7"/>',
  grand: '<path class="fl" d="M12 2.800l2.800 5.900 6.400.8-4.700 4.500 1.200 6.400L12 17.300l-5.700 3.100 1.200-6.400L2.800 9.500l6.400-.8z"/><path d="M12 2.800l2.800 5.900 6.400.8-4.700 4.500 1.200 6.400L12 17.300l-5.700 3.100 1.200-6.400L2.800 9.500l6.400-.8z"/>',
  null: '<ellipse class="fl" cx="12" cy="12" rx="6.500" ry="9"/><ellipse cx="12" cy="12" rx="6.500" ry="9"/><path d="M8 18L16 6"/>', hand,
  "zehn-von-zehn": '<circle class="fl" cx="12" cy="9.500" r="7"/><circle cx="12" cy="9.500" r="7"/><path d="M8 15.500L6.500 22l5.500-3 5.500 3-1.500-6.500"/>' + zahl("10", 12, 12.2, 7.5),
  serie: '<path class="fl" d="M12 2.500c.5 4 5.800 6 5.800 11.700A5.900 5.900 0 0 1 12 21a5.900 5.900 0 0 1-5.800-6.300c0-2.700 1.400-4 2.300-5.700.8 1.300 1.500 1.800 2 2 .8-2.500 0-5.500 1.500-8.500z"/><path d="M12 2.500c.5 4 5.800 6 5.800 11.700A5.900 5.900 0 0 1 12 21a5.900 5.900 0 0 1-5.800-6.300c0-2.700 1.400-4 2.300-5.700.8 1.300 1.500 1.800 2 2 .8-2.500 0-5.500 1.500-8.500z"/>',
  stammgast: '<rect class="fl" x="3.500" y="5" width="17" height="16" rx="2.500"/><rect x="3.500" y="5" width="17" height="16" rx="2.500"/><path d="M8 2.500V7M16 2.500V7"/>' + zahl("20", 12, 17, 8.5),
  "der-alte": klein("kreuz", 1.5, 1.5, 0.42) + klein("pik", 12.5, 1.5, 0.42) + klein("herz", 1.5, 12.5, 0.42, true) + klein("karo", 12.5, 12.5, 0.42, true),
  fehlerfrei: '<path class="fl" d="M7 4h10l4.500 5.500L12 21 2.500 9.500z"/><path d="M7 4h10l4.500 5.500L12 21 2.500 9.500zM2.500 9.500h19M12 21L8 9.500 10 4M12 21l4-11.500L14 4"/>',
  meister: krone, krone,
  // Menü, Einstellungen, Knöpfe
  zug: '<path d="M8.500 5L4 9.500 8.500 14M4 9.500h10.500a5.500 5.500 0 0 1 0 11H9"/>', regler: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle class="fl" cx="16" cy="7" r="2.700"/><circle cx="16" cy="7" r="2.700"/><circle class="fl" cx="8" cy="17" r="2.700"/><circle cx="8" cy="17" r="2.700"/>',
  neu: '<path d="M20 5v5h-5M4 19v-5h5M19.500 10A8 8 0 0 0 5.600 7.500M4.500 14a8 8 0 0 0 13.900 2.500"/>', muell: '<path class="fl" d="M6 7l1 14h10l1-14z"/><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',
  tipp: '<path class="fl" d="M12 2.500a6.800 6.800 0 0 0-4 12.300c.7.600 1 1.300 1 2.200h6c0-.9.300-1.600 1-2.200a6.800 6.800 0 0 0-4-12.300z"/><path d="M9 17c0-.9-.3-1.600-1-2.200a6.800 6.800 0 1 1 8 0c-.7.600-1 1.300-1 2.200zM9.500 20.800h5"/>',
  gegner: '<circle class="fl" cx="9" cy="8" r="3.500"/><path class="fl" d="M2.500 20c0-4 2.600-6 6.500-6s6.500 2 6.500 6z"/><circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-4 2.600-6 6.500-6s6.500 2 6.500 6zM15.500 4.800a3.500 3.500 0 0 1 0 6.400M18 14.600c2.200.8 3.500 2.600 3.500 5.400"/>',
  ton: '<path class="fl" d="M4 9.500h3.500L12 5v14l-4.500-4.500H4z"/><path d="M4 9.500h3.500L12 5v14l-4.500-4.500H4zM15.500 9a4.500 4.500 0 0 1 0 6M18.300 6.300a8.500 8.500 0 0 1 0 11.400"/>',
  blitz: '<path class="fl" d="M13 2.500L5 13.500h6l-1 8 8-11h-6z"/><path d="M13 2.500L5 13.500h6l-1 8 8-11h-6z"/>', legen,
  rueckblick: '<path d="M4 5v4.500h4.500M4.300 9.500A8.500 8.500 0 1 1 3.500 13M12 8v4.500l3 2"/>',
};
/** Symbol als SVG-Text. Unbekannte Namen geben eine leere Fläche. */
export const zeichen = (name) => `<svg class="zeichen" viewBox="0 0 24 24" aria-hidden="true">${Z[name] ?? ""}</svg>`;

/** Gesicht: Augen, Brauen, Nase und drei Münder (ruhig, froh, traurig) – welcher zu sehen ist, sagt die Klasse .froh/.traurig außen (style.css). */
const gesicht = ({ iris, braue, mund, wimpern = `<path d="M18.300 21.100c.7-1.500 3.300-1.500 4 0M25.700 21.100c.7-1.500 3.300-1.500 4 0" stroke="${braue}" stroke-width=".75"/>`, wange = "", y = 27.200 }) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${wange}
<g class="augen"><g fill="#fff"><ellipse cx="20.300" cy="21.500" rx="1.900" ry="1.400"/><ellipse cx="27.700" cy="21.500" rx="1.900" ry="1.400"/></g><g class="blick"><g fill="${iris}"><circle cx="20.300" cy="21.300" r="1.350"/><circle cx="27.700" cy="21.300" r="1.350"/></g><g fill="#fff"><circle cx="20.800" cy="21" r=".45"/><circle cx="28.200" cy="21" r=".45"/></g></g>${wimpern}</g>
<g class="brauen" stroke="${braue}" stroke-width="1.050"><path class="bl" d="M18.200 18.700c1.100-.9 2.700-1 4-.4"/><path class="br" d="M29.800 18.700c-1.100-.9-2.700-1-4-.4"/></g>
<path d="M24.200 22.300c.2 1.200.7 1.900.5 2.400-.2.400-.9.400-1.500.2" stroke="#7a3d22" stroke-opacity=".4" stroke-width=".8"/>
<g transform="translate(24 ${y})" stroke="${mund}" stroke-width="1.100"><path class="m-ruhig" d="M-2.800-.4c1.500 1.500 4.100 1.500 5.600 0"/><path class="m-froh" d="M-3.200-.7c1.900.6 4.500.6 6.400 0-.5 2.200-1.700 3.100-3.200 3.100s-2.700-.9-3.200-3.100z" fill="#fff" stroke-width=".8"/><path class="m-traurig" d="M-2.300 1c1.300-1.200 3.300-1.200 4.600 0"/></g></g>`;
const kopf = (grund, hemd, haut, haareHinten, haareVorn, kragen, zuege) => `<svg class="portraet" viewBox="8 5.500 32 32" aria-hidden="true"><rect width="48" height="48" fill="${grund}"/>${haareHinten}<path d="M7 48c.5-9.500 6.500-13.500 17-13.500S40.500 38.500 41 48z" fill="${hemd}"/>${kragen}<path d="M19.500 28h9v7.200a4.500 4.500 0 0 1-9 0z" fill="${haut}"/><path d="M19.500 30.500c2.500 2 6.500 2 9 0v2.200c-2.800 1.800-6.200 1.800-9 0z" fill="#000" opacity=".12"/><path d="M15.800 20.500c0-6 3.200-9.500 8.200-9.500s8.200 3.500 8.200 9.500c0 6.500-3.700 11-8.200 11s-8.200-4.500-8.200-11z" fill="${haut}"/>${haareVorn}${gesicht(zuege)}</svg>`;
/** Porträts: 0 = du, 1 = Lena, 2 = Max. Das SVG ist rund, damit nichts übersteht. */
export const PORTRAET = [
  kopf("#cfe0d7", "#2f6b55", "#dcb08e", "", '<path d="M15 21c-1.500-8 3-12.500 9.500-12.500S34.500 13 33 21c-.8-3-2-4.500-3.500-5.500-4 1.200-8 1-11 0-1.700 1.200-2.700 2.800-3.500 5.500z" fill="#4a3a30"/>', "", { iris: "#3b2f28", braue: "#4a3a30", mund: "#8f4a3a" }),
  kopf("#d3dfe8", "#365f7d", "#eabf9f", '<path d="M12.500 24c0-9 4-15.500 11.500-15.500S35.500 15 35.500 24c0 5 .8 8 1.500 10.500-3 1.800-6 2-8.500 1.500h-9c-2.500.5-5.500.3-8.500-1.500.7-2.500 1.500-5.500 1.500-10.500z" fill="#8c4a2b"/>', '<path d="M15.300 23c-.8-8.500 3-13 8.700-13s9.500 4.500 8.700 13c-1-4-3.200-7-6.200-8.700-2.500 2.700-6.500 3.600-9.200 4.300-.9 1.100-1.600 2.600-2 4.400z" fill="#a4582f"/>', "", { iris: "#2f5a48", braue: "#83431f", mund: "#b03f3f", wimpern: '<g stroke="#4a2a1c" stroke-width=".8"><path d="M18 21.200c.5-1.300 3.300-1.900 4.500-.1M18 21.200l-.8-.5M30 21.200c-.5-1.300-3.300-1.900-4.500-.1M30 21.200l.8-.5"/></g>', wange: '<g fill="#e0796a" opacity=".28"><circle cx="18.300" cy="25" r="1.700"/><circle cx="29.700" cy="25" r="1.700"/></g>' }),
  kopf("#e8dcc6", "#7b4a35", "#d9a57f", "", '<path d="M15.600 20c-1.800-7.500 1.500-12.500 8.900-12.500 6 0 9.600 4 7.900 12.500-.5-2.500-1.300-4-2.400-5-4 .3-8.700-.3-11.500-2-.8 2-2.300 4-2.900 7z" fill="#2b2522"/><path d="M15.800 22c.9 2.500 2 3.800 4 4 1.500-1.300 6.900-1.300 8.400 0 2-.2 3.100-1.500 4-4 .2 6-3.200 11-8.200 11s-8.400-5-8.200-11z" fill="#2b2522"/>', '<path d="M19 34.700l5 5.300 5-5.300 2 1-7 8-7-8z" fill="#f4ece0"/>', { iris: "#33241c", braue: "#2b2522", mund: "#eab391", y: 28 }),
];
