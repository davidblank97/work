# Laufring-Korrektur

Eigene Offline-App: `Laufring_Korrektur.html` im Browser öffnen (Chrome oder Edge).
Die Datei wird aus `src/` gebaut: `node build.js` in diesem Ordner.

**Noch in Entwicklung.** Die Werte vor dem Einsatz an der Maschine prüfen.

## Wozu

Sitzt der Laufring nicht genau mittig zum Rohr, wandert die Fuge beim Umlauf
unter dem Brenner hin und her, und zwar wie eine Sinuskurve. Die App rechnet
aus vier Messungen aus, wann und wie oft OSC IN oder OSC OUT gedrückt werden muss,
und sagt das während des Schweißens an.

## Ablauf

1. **Messen.** Den Brenner bei 0°, 90°, 180° und 270° mittig über die Fuge stellen
   und jeweils den Wert von „OSC Position Feedback“ eintragen.
   - Grün: Die vier Punkte passen zu einer Sinuskurve.
   - Gelb: 0° + 180° und 90° + 270° weichen mehr als die Toleranz voneinander ab.
     Dann lieber noch einmal messen.
2. **Rohr und Fahrt.**
   - Mit **Load schedule (XML)…** eine Schedule-Datei laden. Durchmesser,
     Fahrgeschwindigkeit und Segmentlängen werden übernommen.
   - Oder alles von Hand eintragen: Durchmesser, travel speed und Umdrehungen.
   - **Use manual values** schaltet zurück auf die Handeingabe.
   - Bei `mode = 2` (Handstopp) endet der Live-Modus nicht von selbst.
3. **Start und Korrektur.**
   - Startwinkel der ersten Raupe (in °) und Versatz je Raupe.
     Die App rechnet den Start der eingestellten Raupe aus.
   - Korrektur: Standard ist **bei 1 Schritt Abweichung**. Gedrückt wird genau dann,
     wenn die Sollkurve einen Schritt (z. B. 0,1 mm) vom aktuellen OSC-Wert weg ist,
     jedes Mal einmal. Wahlweise geht es auch in festen Abständen („alle … °“ oder
     „alle … s“); dann wird pro Abstand auf die Mitte des nächsten Abschnitts korrigiert.
   - Schritt je Tastendruck in mm.
   - Haken bei „OSC OUT raises the position value“, wenn OUT den Feedback-Wert
     größer macht. Sonst Haken weg, dann werden IN und OUT getauscht.
4. **Kurve und Plan.** Die Kurve zeigt Messpunkte, Start und die Korrekturpunkte.
   Der Plan listet Zeit, gefahrenen Winkel, Position (°), Soll-OSC und die Tastendrücke.
   **Print plan** druckt ihn aus.
5. **Live.**
   - OSC vor dem Start auf den angezeigten Wert stellen.
   - Mit dem Zünden **Start** drücken (oder Leertaste).
   - Ein Timer zählt bis zur nächsten Korrektur herunter, daneben steht die Taste
     (z. B. „1× OSC IN“). Der Balken darunter läuft dabei leer. In den letzten
     Sekunden (Vorankündigung) wird die Zahl farbig, beim Druck steht „jetzt: 1× OSC IN“.
   - Beim Druck erscheint zusätzlich ein großer grüner Pfeil: OUT nach rechts,
     IN nach links. Mit „Invert arrows“ (Abschnitt 3) zeigen die Pfeile andersherum.
   - Ton wie beim Rennstart: In den letzten Sekunden vor der Korrektur piept es
     einmal pro Sekunde kurz und tief (bei Vorankündigung 3: drei – zwei – eins),
     beim Drücken kommt ein langer, hoher Ton. Die Richtung zeigen Anzeige und Pfeil.
   - Darunter: Soll-OSC, aktuelle Brennerposition (°) und Restzeit.
   - **Show on top (PiP)** öffnet ein kleines Fenster mit derselben Anzeige samt Timer, das über FireView liegen bleibt.
   - **Stop** oder **Esc** hält an.
   - **Download log (CSV)** speichert, was angesagt wurde.

Alle Eingaben bleiben im Browser gespeichert.

## Was noch kommt

- **Stufe B:** Die App liest das OSC-Feedback vom Bildschirm mit, vergleicht
  es mit dem Soll und erkennt den Start.
- **Stufe C:** Ein kleines Hilfsprogramm drückt OSC IN/OUT selbst. Das ist
  standardmäßig aus und muss vorher mit QS, Schweißaufsicht und Liburdi
  abgestimmt sein.
- **Später:** Die Verbindung zum Schedule Editor.

## Tests

`cd tests && npm test` (nutzt Playwright aus `Schedule_editor/tests`).
