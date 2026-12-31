# Partychaos

Web-App für Gruppenspiele an Silvester, Geburtstagen und anderen Festen: Spieler eintragen, zufällige Gruppen mischen, Spiele werten,
am Ende die Rangliste sehen. Kein Server, keine Anmeldung, keine fremden Bibliotheken.

## Starten

```sh
./start.sh
```

Das Skript zeigt die Adresse für diesen Rechner und die für das iPhone. Das iPhone muss im selben WLAN sein. In Safari über
*Teilen → Zum Home-Bildschirm* wird daraus ein Symbol wie bei einer normalen App. `Ctrl+C` beendet den Server.

Auf diesem Rechner geht es auch ohne Skript: `app/index.html` doppelklicken. Die Daten sind dann getrennt von denen unter `localhost`.

## Regeln

- **Gruppen:** Die Namen werden beim Start ausgelost und bleiben für die ganze Spielparty. Vor jedem Spiel werden nur die Spieler neu
  gemischt, und zwar so, dass möglichst jeder mal mit jedem in einer Gruppe ist. Die Größe der Gruppen unterscheidet sich höchstens um einen Spieler.
- **Jeder gegen jeden:** Pro Durchgang tritt aus jeder Gruppe ein Spieler an, der Sieger holt die Punkte für seine Gruppe. In kleineren
  Gruppen spielt jemand ein zweites Mal. Die Gegner wechseln über die Party möglichst ab. Bei manchen Spielen punktet jeder, der es schafft, also auch mehrere oder niemand.
- **Gruppenspiel:** Die Zahl der Runden ist offen. Nach jeder Runde tippt der Spielmacher auf die Siegergruppe, bis er das Spiel beendet.
- **Vor dem Start:** Punkte pro Runde, Spielvariante und Reihenfolge der Spiele werden beim Anlegen der Party festgelegt und stehen danach fest.
- **Noch eine Runde:** Nach jedem Spiel lässt es sich mit denselben Gruppen fortsetzen. Die Punkte kommen zu denen des Spiels dazu.
- **Dauer:** Jedes Spiel hat eine geschätzte Dauer für 10 Spieler, anfangs 10 Minuten, änderbar unter *Spiele verwalten*. Die Auswahl rechnet
  sie auf die Spieler und Gruppen des Abends um und zeigt die Summe.
- **Material:** Vor der Spielauswahl tippt man an, was da ist, oder wählt „Egal“. Passende Spiele stehen oben. Vor dem Start zeigt eine Liste die Mengen für die ganze Party.
  Im Editor steht pro Zeile ein Material, zum Beispiel `Pappbecher: 10 pro Gruppe`, `Trinkhalme: 1 pro Spieler`, `Glas: 1` oder `Tisch`.
- **Vorschlag:** Für 30 Minuten bis 2 Stunden stellt die App passende Spiele zusammen, Duelle und Gruppenspiele im Wechsel.
- **Kommen und gehen:** Zwischen zwei Spielen lassen sich Spieler dazunehmen und herausnehmen. Wer geht, behält seine Punkte, wer neu ist, startet bei 0.
- **Verlauf:** Die letzten 20 Partys bleiben mit Rangliste gespeichert.
- **Rangliste:** Jeder Spieler sammelt die Punkte seiner jeweiligen Gruppe. Bei Gleichstand teilen sich Spieler den Platz.

- **Formate:** hochkant, quer und Fernseher. Das Fernsehformat zeigt jede Seite ohne Scrollen, so groß es geht. Auf großen Bildschirmen ist es von
  selbst an, sonst über 📺 auf der Startseite oder oben rechts im Querformat. Die Wahl bleibt gespeichert.

## Speicherung

Spiele, Bilder und die laufende Party liegen im Browser des Geräts. Safari löscht die Daten einer Webseite, die sieben Tage lang nicht
benutzt wurde; für das Symbol auf dem Home-Bildschirm gilt das nicht. Beide haben getrennte Daten, also am besten gleich über das Symbol arbeiten.

## Aufbau

| Datei | Inhalt |
|---|---|
| `app/js/logic.js` | Regeln: Gruppen, Durchgänge, Punkte, Rangliste |
| `app/js/data.js` | 50 Gruppennamen, Symbole, mitgelieferte Spiele, bekannte Spieler zum Antippen, Begriffe und Wörter |
| `app/js/anim.js` | Zeichentrick: Figuren, Szenen der Spiele, Podest und Siegerbilder als SVG |
| `app/js/sound.js` | Töne |
| `app/js/store.js` | Speichern und Verkleinern der Bilder |
| `app/js/app.js` | Bildschirme |
| `tests/` | `python3 -m http.server` im Projektordner starten, dann `/tests/test.html` öffnen |
