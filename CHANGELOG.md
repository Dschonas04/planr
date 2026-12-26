# Änderungen

## Unveröffentlicht

- Leisten, Menüs, Dialoge, Konto- und Verwaltungsseiten nach dem Design-System des Baukastens: gleiche Abstände, Größen und Knöpfe, Kopf mit Titel und Schließen, Formulare mit höchstens 560 px Breite.
- Konten als Tabelle. „Konto anlegen“ öffnet das Formular erst bei Bedarf.
- Labels, Zustände und Meldungen sind normaler Text mit einem kleinen farbigen Zeichen davor, ohne farbige Schrift und ohne Blasen.
- Dunkler Modus nach der Einstellung des Systems. Plan und 3D-Ansicht bleiben hell wie der Ausdruck.
- Baukasten 0.14.1.
- Aussehen wie Nexora: warmes Hellgrau, runde Ecken, Akzent schwarz. Auf der Zeichenfläche bleibt die Auswahl blau, damit sie sich von schwarzen Linien abhebt.
- SSO: eigene Keks-Namen je App. Apps auf demselben Host überschrieben sich Sitzung und Rückweg, die Anmeldung endete mit „Die Anmeldung ist abgelaufen“. Einmal neu anmelden nötig.
- Sicherheit: Wird SSO abgeschaltet, gilt keine bestehende SSO-Sitzung mehr.
### Geändert
- Farben wie Nexora: Grauweiß statt Sand, Blau statt Orange als Akzent, auch auf der Zeichenfläche.

## 2.1.0: 2026-11-16

### Neu
- **Anmeldung per SSO** (OpenID Connect), einstellbar unter Konto → Anmeldung
  (SSO). Konten werden an das Anbieter-Konto gebunden; neue Konten entstehen
  nur bei offener Registrierung oder über die Freigabeliste.
- Neues App-Logo, auch als Favicon.

### Geändert
- Anmeldeseite überarbeitet, „oder“ vor dem SSO-Knopf.
- React 19.3, Vite 8, Node 26, Alpine 3.24.
- Fertige Container-Images für amd64 und arm64 auf GitHub Packages
  (`ghcr.io/dschonas04/planr`), siehe README.
- Go 1.27.4.

## 2.0.0: 2026-10-03

Planr plant jetzt ganze Einfamilienhäuser und läuft als Mac-Programm.

### Neu
- **Geschosse** mit Höhenlage, lichter Höhe und Deckenstärke; Geschossleiste,
  neues Geschoss mit übernommenen Außenwänden, Unterlage des Geschosses darunter.
- **Wandaufbauten** mit Schichten, Schraffur, Gehrung und T-Stoß; U-Wert nach
  DIN EN ISO 6946 und Vergleich mit der GEG-Referenz.
- **Treppen** (gerade, L, U) nach DIN 18065 mit Prüfung und automatischer
  Deckenöffnung.
- **Dach** (Sattel, Walm, Pult, Flach) mit Kniestock und Überstand; Linien der
  lichten Höhe im Dachgeschoss.
- **Bemaßung**: automatische Außenmaßketten, freie Maßlinien,
  Öffnungsbeschriftung mit Brüstungshöhe, Architektenschreibweise.
- **Präzises Zeichnen**: Zahleneingabe für Länge und Winkel, rechtwinklig mit
  Umschalt, Fang an Endpunkten, Mitten, Wandachsen und Spurlinien.
- **Raumstempel** und **Wohnflächenberechnung nach WoFlV** (Tabelle, CSV, PDF).
- **PDF-Pläne** im Maßstab mit Plankopf, Nordpfeil und Maßstabsleiste.
- **3D** des ganzen Hauses mit Decken, Treppen und Dach.
- **Mac-Programm** (`.dmg`): eingebetteter Server im Einzelplatz-Betrieb,
  WebKit-Fenster, native Sichern-/Öffnen-Dialoge, Programmmenü.
- Rückfragen in der Oberfläche statt Browser-Dialogen; Exporte über einen
  gemeinsamen Speicherweg.

### Format
- Projektdateien tragen `version: 2`. Dateien der Version 1 werden beim Öffnen
  ergänzt (Höhenlagen übereinander, kein Dach, leere Treppen/Maße/Stempel).

## 1.0.0: 2026-09-17

Erste Version für den geschäftlichen Einsatz.

### Neu
- **Konten**: Einrichtung (erstes Konto wird Administrator), Anmeldung,
  Registrierung (standardmäßig geschlossen), Passwortänderung, Sperren,
  Rollen Administrator/Nutzer.
- **Projekte auf dem Server**: Projektliste mit Raumzahl und Fläche, Öffnen,
  Import von `.planr`, Löschen; automatisches Speichern kurz nach jeder
  Änderung mit Anzeige des Speicherstands.
- **Teilen**: Link zum Ansehen samt 3D-Ansicht, ohne Konto, zurückziehbar;
  Exporte des Servers (DXF, PNG, SVG, `.planr`) direkt aus der Oberfläche.
- **Verwaltung**: Konten anlegen, sperren, Passwort setzen, löschen (Projekte
  gehen an den Administrator über); Datensicherung als `tar.gz`.
- **Datenschutz**: Impressum und Datenschutzerklärung (mit Vorlage) pflegbar
  und verlinkt; Export aller eigenen Daten; Konto samt Projekten löschen.
- **Sicherheit**: Anmeldung und Eigentumsprüfung in allen Projekt-, Export- und
  Import-Aufrufen, Content-Security-Policy und weitere Sicherheits-Header,
  CSRF-Schutz, Anfragebremse, bcrypt, gehashte Sitzungen, Projektkennungen mit
  128 statt 32 Bit.
- **Betrieb**: Einstellungen über Umgebungsvariablen, Prometheus-Metriken
  (`PLANR_METRIKEN=ja`), Versionsangabe unter `/healthz`.

### Migration von 0.x
- Beim ersten Aufruf nach dem Update richtet jemand das erste Konto ein; alle
  bestehenden Projekte gehören danach diesem Konto.
- Die REST-API verlangt jetzt eine Anmeldung. Skripte, die `/api/projects`
  ohne Sitzung aufgerufen haben, brauchen ein Konto.
- Bestehende Freigabe-Links bleiben gültig.
