// Rechnet im Hintergrund, damit der Tisch flüssig bleibt.
import { aufgabe } from "./denker-aufgaben.js";
self.onmessage = (e) => {
  const { nr, art, daten } = e.data;
  try { self.postMessage({ nr, wert: aufgabe(art, daten) }); } catch (err) { self.postMessage({ nr, fehler: String(err?.stack ?? err) }); }
};
