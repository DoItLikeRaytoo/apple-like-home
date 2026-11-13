# Apple Like 1.0 – eigene Startseite für den Samsung S95F

Normale Tizen-Web-App (HTML/CSS/JavaScript), kein Root, keine Systemänderung.
Deinstallierbar wie jede andere App. Aussehen nach der Clean-Your-TV-Startseite (Apple TV 4K):
schwarzer Grund, Begrüßung + Uhr + Datum oben links, Pillen oben rechts, großer App-Name mit Farbglühen,
Dock-Leiste mit 4 Apps, Raster darunter, ein Glas-Rahmen, der von Kachel zu Kachel springt.

## Inhalt
- config.xml       App-Beschreibung (ID AplLike001.AppleLike; Rechte: Apps starten, App-Liste lesen, Farbtasten, TV-Fenster für Eingänge)
- css/app.css      Darstellung (1920×1080)
- js/apps.js       Deine Apps: Reihenfolge, Kachelfarbe, Logo, Erkennung · GH_DOCK = Anzahl Apps im Dock
- js/platform.js   Zugriff auf den Fernseher (tizen.*); im Browser eine Attrappe
- js/app.js        Oberfläche, Fernbedienung, Uhr, Eingänge-Menü, App-Start, Diagnose
- js/hometest.js   Aufzeichnung, was beim Drücken der Home-Taste passiert (Grün)
- fonts/Outfit.ttf Schrift Outfit (SIL Open Font License, siehe LICENSE-Outfit.txt)
- icons/           eigene Logos

## Bedienung
◀ ▶ ▲ ▼ bewegen · ▲ aus dem Dock = obere Leiste (Eingänge, WLAN, Einstellungen) · OK öffnen
Zurück: schließt Menü/Diagnose, verlässt einen Eingang, springt sonst ins Dock (Apple Like bleibt offen)
Blau = Diagnose · Grün = Home-Test · Rot = Home-Test löschen

## Anpassen
- Reihenfolge: Einträge in js/apps.js verschieben. Die ersten GH_DOCK (4) stehen im Dock.
- Dock-Größe: GH_DOCK = 5, 6 oder 7 (das Raster bekommt gleich viele Spalten, Kacheln werden kleiner).
- Kachel: bg (Hintergrund), logo (Datei in icons/), white: true färbt das Logo weiß, label = Schriftzug daneben.
- Apps ohne eigenes Logo bekommen das Symbol vom Fernseher, die Kachelfarbe wird aus dessen Rand gelesen.
- Danach Version in config.xml erhöhen und pushen → GitHub baut das Release, TizenBrew Installer → Install from GitHub.

## Am PC ansehen
index.html in Chrome öffnen (Pfeiltasten, Enter, Esc, D, H). Dort gibt es keine echten Apps und Eingänge.

## Bekannte Grenzen
- Kann die Samsung-Startseite nicht ersetzen; die Home-Taste gehört dem System. Mit „Autorun Last App“ startet
  Apple Like nach dem Einschalten, wenn es zuletzt offen war.
- Eingänge: HDMI/Live-TV werden über das TV-Fenster in Apple Like im Vollbild gezeigt (Zurück = Startseite).
  Ob dabei Spielmodus/VRR/120 Hz wie beim normalen Umschalten greifen, ist am S95F noch nicht geprüft.
- Einstellungen-Pille: sucht die Samsung-Einstellungen-App per Name; die Diagnose zeigt, ob sie gefunden wurde.
