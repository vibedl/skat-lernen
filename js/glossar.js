// Skat-Wörter: für das Wörterbuch im Lernkurs und für die Erklärungen, die beim Antippen eines Worts aufpoppen.
export const GLOSSAR = [
  ["Alleinspieler", "Wer das Reizen gewonnen hat und gegen die beiden anderen spielt."],
  ["Der Alte", "Der Kreuz-Bube – höchste Karte im Farbspiel und Grand."],
  ["Augen", "Punktwerte der Karten (A 11, 10 10, K 4, D 3, B 2). 120 im Spiel."],
  ["Bedienen", "Die angespielte Farbe (oder Trumpf) zugeben – Pflicht, wenn man sie hat."],
  ["Blank", "Nur eine Karte einer Farbe (z. B. „blanke Zehn“)."],
  ["Drücken", "Zwei Karten nach dem Skataufnehmen weglegen. Sie zählen am Ende für den Alleinspieler."],
  ["Durchmarsch", "Im Ramsch alle Stiche machen – dann gewinnt man ausnahmsweise."],
  ["Fehlfarbe", "Eine Farbe, von der ein Spieler keine Karte mehr hat."],
  ["Grand", "Spiel, in dem nur die vier Buben Trumpf sind. Grundwert 24."],
  ["Grundwert", "Karo 9, Herz 10, Pik 11, Kreuz 12, Grand 24."],
  ["Hand", "Spielen, ohne den Skat aufzunehmen. Eine Stufe mehr."],
  ["Hinterhand", "Dritter Spieler im Stich; beim Reizen reizt sie zuletzt. Bei drei Spielern ist das der Geber."],
  ["Kontra / Re", "Gegner verdoppeln das Spiel (Kontra), Alleinspieler verdoppelt nochmal (Re). Nicht in der offiziellen Skatordnung, aber verbreitet."],
  ["Mittelhand", "Zweiter Spieler im Stich; beginnt das Reizen gegen die Vorhand."],
  ["Null", "Spiel ohne Trumpf, bei dem der Alleinspieler keinen Stich machen darf."],
  ["Ouvert", "Offen: Der Alleinspieler legt seine Karten auf den Tisch."],
  ["Passe / Weg", "Ich reize nicht (weiter)."],
  ["Ramsch", "Wenn alle passen: Jeder spielt für sich, wer die meisten Augen bekommt, verliert. Hausregel."],
  ["Reizen", "Versteigerung vor dem Spiel – wer den höchsten Wert nennt, spielt allein."],
  ["Schmieren", "Dem Partner, der den Stich macht, eine Karte mit vielen Augen zugeben."],
  ["Schneider", "Eine Partei hat 30 Augen oder weniger. Bringt eine Stufe mehr."],
  ["Schwarz", "Eine Partei hat keinen einzigen Stich. Bringt eine weitere Stufe."],
  ["Skat", "Die zwei verdeckten Karten in der Mitte."],
  ["Spitzen", "Die lückenlos vorhandenen (mit) oder fehlenden (ohne) obersten Trümpfe."],
  ["Stechen", "Mit Trumpf einen Stich gewinnen, wenn man die Farbe nicht bedienen kann."],
  ["Stich", "Drei Karten – je eine pro Spieler. Die höchste gewinnt."],
  ["Überreizt", "Mehr gereizt, als das Spiel wert ist. Automatisch verloren."],
  ["Vorhand", "Sitzt links vom Geber, spielt die erste Karte aus und hört beim Reizen."],
  ["Trumpf", "Karten, die jede andere Farbe schlagen. Im Farbspiel alle Buben und die gewählte Farbe, im Grand nur die Buben."],
  ["Trumpf ziehen", "Selbst Trumpf ausspielen, damit die Gegner ihre Trümpfe zugeben müssen. Danach sind deine Asse sicher."],
  ["Asse abholen", "Asse ausspielen, solange alle die Farbe noch bedienen müssen. Später könnte jemand stechen."],
  ["Abwerfen", "Eine Karte legen, die den Stich nicht gewinnt, weil man die Farbe nicht mehr hat und nicht stechen will."],
  ["Lange Farbe", "Eine Farbe, von der du viele Karten hast. Der Alleinspieler hat dort oft nur wenige und muss stechen oder abgeben."],
  ["Kurze Farbe", "Eine Farbe, von der du wenige Karten hast. Ist sie weg, kannst du sie später stechen."],
  ["Gegenspieler", "Die beiden, die zusammen gegen den Alleinspieler spielen. Ihre Augen zählen gemeinsam."],
];
const klein = (s) => s.toLowerCase().replace(/[^a-zäöüß ]/g, "").trim();
const VERZEICHNIS = new Map(GLOSSAR.flatMap(([w, t]) => w.split(" / ").map((x) => [klein(x), [w, t]])));
for (const [form, wort] of Object.entries({ schmiere: "schmieren", stechen: "stechen", lange: "lange farbe", kurze: "kurze farbe", passen: "passe", bedienen: "bedienen", gereizt: "reizen", trumpfkarten: "trumpf", "gegenspieler": "gegenspieler", "überreizt": "überreizt", "blanke zehn": "blank" })) if (VERZEICHNIS.has(wort)) VERZEICHNIS.set(form, VERZEICHNIS.get(wort));
/** [Wort, Erklärung] zu einem fett gedruckten Ausdruck, sonst null. */
export const erklaere = (text) => VERZEICHNIS.get(klein(text)) ?? null;
