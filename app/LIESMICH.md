# Apple Like – eigene Startseite für den Samsung S95F

Normale Tizen-Web-App (HTML/CSS/JavaScript), kein Root, keine Systemänderung.
Deinstallierbar wie jede andere App. Aussehen nach der Clean-Your-TV-Startseite (Apple TV 4K):
schwarzer Grund, Begrüßung + Uhr + Datum oben links, Pillen oben rechts, großer App-Name mit Farbglühen,
Dock-Leiste mit 4 Apps, Raster darunter, ein Glas-Rahmen, der von Kachel zu Kachel springt.

## Inhalt
- config.xml       App-Beschreibung (ID AplLike001.AppleLike; Rechte: Apps starten, App-Liste lesen, Farbtasten, TV-Fenster für Eingänge)
- css/app.css      Darstellung (1920×1080)
- js/apps.js       Deine Apps: Reihenfolge, Kachelfarbe, Logo, Erkennung · GH_DOCK = Anzahl Apps im Dock
- js/platform.js   Zugriff auf den Fernseher (tizen.*); im Browser eine Attrappe
- js/app.js        Oberfläche, Fernbedienung, Uhr, Xbox-Pille, App-Start, Home-Rückkehr, Diagnose
- js/tick.js       Hintergrund-Takt (Worker), wird vom TV nicht gebremst
- js/hometest.js   Aufzeichnung, was beim Drücken der Home-Taste passiert (Grün)
- fonts/Outfit.ttf Schrift Outfit (SIL Open Font License, siehe LICENSE-Outfit.txt)
- icons/           eigene Logos

## Bedienung
◀ ▶ ▲ ▼ bewegen · ▲ aus dem Dock = obere Leiste (Eingänge, WLAN, Einstellungen) · OK öffnen
Zurück: schließt Menü/Diagnose, verlässt einen Eingang, springt sonst ins Dock (Apple Like bleibt offen)
Blau = Diagnose · Gelb = Home-Rückkehr ein/aus · Grün = Home-Test · Rot = Home-Test löschen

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
- Xbox-Pille: schaltet direkt auf HDMI 1 (tvwindow.setSource + Samsungs TV-Viewer org.tizen.tv-viewer mit
  change_source=13). So zeigt der TV das Bild selbst (Spielmodus usw.). Klappt das nicht, zeigt Apple Like HDMI 1
  im Vollbild selbst (Zurück = Startseite). Anderer Eingang: XBOX_HDMI in js/app.js ändern.
- Home-Taste: gehört dem System, keine App bekommt sie zu sehen.
  · Home in Apple Like: Apple Like merkt, dass es verdeckt wurde, und holt sich nach ca. 0,3 s zurück.
  · Home in einer App (z. B. Twitch): Der TV meldet das nicht. Einziges messbares Zeichen: Samsungs Startseite
    startet ~8–10 s danach ihren Gaming-Hub-Dienst (com.samsung.tv.ghservice). Apple Like prüft im Hintergrund
    alle 0,2 s die laufenden Apps (Worker-Takt; normale Timer bremst der TV im Hintergrund auf 1×/s, nach einigen
    Minuten bis 1×/min) und kommt sofort nach vorne, wenn der Dienst erscheint. Erscheint er schon < 7 s nach dem
    Öffnen der App, ist es kein Home in dieser App und wird ignoriert.
  · App beenden (Zurück, bis sie zugeht): Apple Like kommt sofort.
  · Home innerhalb von 4 s nochmal drücken = Samsung-Startseite bleibt. Gelbe Taste schaltet die Funktion aus.
  · Diagnose (Blau): Protokoll mit Zehntelsekunden – jede App, die startet (+) oder endet (−, mit Lebensdauer).
- Einstellungen-Pille: sucht die Samsung-Einstellungen-App per Name; die Diagnose zeigt, ob sie gefunden wurde.
