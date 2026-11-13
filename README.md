# Apple Like

Startseite (Launcher) für den Samsung S95F (Tizen 9) im Stil der Apple-TV-4K-Startseite:
schwarzer Grund, Begrüßung, Uhr und Datum oben links, Eingänge/WLAN/Einstellungen oben rechts,
großer App-Name mit Farbglühen, Dock mit 4 Apps, Raster darunter, ein Glas-Rahmen als Fokus.

Eigene App neben Glass Home (eigene App-ID `AplLike001.AppleLike`), beide können gleichzeitig installiert sein.

- App-Code: `app/` (Details und Anpassen: `app/LIESMICH.md`)
- Neue Version: Versionsnummer in `app/config.xml` erhöhen, auf main pushen → GitHub baut `AppleLike.wgt` und legt das Release an.
- Installation am TV: TizenBrew Installer → Install from GitHub → `DoItLikeRaytoo/apple-like-home`
- Aussehen nachempfunden der Startseite aus [Gathin23/cleanyourtv](https://github.com/Gathin23/cleanyourtv) (MIT). Schrift Outfit (SIL OFL 1.1).
