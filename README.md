# BearAir Paintshop

Zwei Lackierungen für Microsoft Flight Simulator 2024. Dieses Repository enthält die Generatoren und die BearAir-Gestaltung. Die Paint-Kits bleiben lokal.

| Flugzeug | Kennung | Stand | SDK-Projekt |
| --- | --- | --- | --- |
| Laboria · PMDG 737-800 und BBJ2 | D-BEAR1 | 5 | `Laboria5/BearAir.xml` |
| Vesper · Cessna Citation X (C750) | D-BEAR2 | 4 | `Vesper/Project4/Vesper.xml` |

Die Nummern bezeichnen die jeweiligen Entwicklungsstände. Die Änderungen aus den Zwischenschritten sind eingearbeitet. Beide Generatoren können ohne frühere Builds gestartet werden.

## Vorbereitung

Unter Windows mit Node.js 24 und npm im Stammverzeichnis `npm ci` ausführen. Für die Schriftzüge werden Arial und Georgia verwendet. Für Vesper zusätzlich Python 3 mit NumPy und OpenCV einrichten. Für die Kompilierung wird das MSFS 2024 SDK benötigt.

## Paintshop auf dem Gaming-PC

In `D:\BearAir` nach jeder Änderung den passenden Generator starten.

| Flugzeug | Aufruf | Im MSFS 2024 Developer Mode öffnen |
| --- | --- | --- |
| Laboria | `Paintshop.cmd Development Laboria` | `D:\BearAir\Development\Laboria\BearAir.xml` |
| Vesper | `Paintshop.cmd Development Vesper` | `D:\BearAir\Development\Vesper\Vesper.xml` |

**Development** erzeugt die Projektquellen in einem temporären Verzeichnis und tauscht sie nach erfolgreicher Generierung im jeweiligen Entwicklungsprojekt aus. Änderungen am Design deshalb in den Generatoren oder unter `Grafik/` vornehmen. Im Project Editor nach Abschluss der Generierung **Build and Mount** wählen und die Lackierung erneut auswählen. Die Installation in `D:\fsim\AddOns` bleibt unverändert. Die Aktualisierung eines bereits geladenen Flugzeugs kann vom Modell abhängen.

**Release** kompiliert den zuletzt erzeugten Entwicklungsstand bei geschlossenem Simulator und installiert ihn nach der Paketprüfung. Für Vesper `Paintshop.cmd Release Vesper`, für Laboria `Paintshop.cmd Release Laboria` verwenden. Bei Änderungen am Generator vorher erneut Development ausführen.

Die älteren Aufrufe über `Build-AddOns.cmd` verwenden weiterhin die separaten Projekte `Laboria5` und `Vesper/Project4`. Sie können eine neuere Installation aus dem Entwicklungsprojekt wieder überschreiben.

## Laboria

Das entpackte PMDG-Paint-Kit unter `PaintKit/` ablegen. Direkt darunter erwartet der Generator `Fuselage/`, `Generic/` und `Livery Template for export in FS2024/PMDG 737-800/`. Der PSD-Leser setzt die in `render5.js` angegebenen Dateinamen und Ebenen voraus.

```powershell
node build5.js PaintKit Laboria5
```

Der zweite Pfad muss neu sein. Der Build prüft beide Varianten automatisch. Für eine erneute Prüfung dient `node pruefen.js Laboria5`.

Farben, Kennung, Winglets und Breite der Wortmarke stehen in `bearair5.json`. Die Position des Namens an den vorderen Fenstern, die Leitwerksgeometrie und die beiden Triebwerkstatzen sind in `render5.js` festgelegt. Die älteren Werte `tailWidth` und `pawWidth` haben in diesem Stand keine Wirkung.

## Vesper

Das C750-Paint-Kit V1.4 unter `Vesper/Paint Kit V1.4/` entpacken. Die GLB-Datei muss eine Ebene darunter liegen (`*/*.glb`), die zugehörigen BaseColor-Dateien im Unterordner `textures/`.

```powershell
python -m pip install -r Vesper/requirements.txt
python Vesper/design4.py
```

Der Generator projiziert die Gestaltung über das 3D-Modell auf die vier Texturbereiche. Er schreibt das Projekt unter `Vesper/Project4/` und die Seitenansichten nach `Vesper/sides4.jpg`. Ein erneuter Lauf überschreibt die erzeugten Dateien. Die Kennung steht in `Vesper/lettering.js` und im Auswahlnamen in `Vesper/design4.py`.

## Lokale Dateien

### Frühere SDK-Projekte separat bauen

Nach der Generierung im Ordner `D:\BearAir` bei geschlossenem Simulator ausführen. Die Skripte arbeiten mit den vorhandenen SDK-Projekten. Nach Designänderungen zuerst die Projektquellen aktualisieren.

| Aufruf | Wirkung |
| --- | --- |
| `Build-AddOns.cmd` | Laboria und Vesper nacheinander kompilieren und installieren |
| `Laboria5-build.cmd` | Nur Laboria |
| `Vesper4-build.cmd` | Nur Vesper |
| `Build-AddOns.cmd Both sync` | Bereits kompilierte Pakete prüfen und bei Abweichungen installieren |

Der Build verwendet `D:\MSFS2024SDK\Tools\bin\fspackagetool.exe` mit der Steam-Option. Nach erfolgreicher Kompilierung prüft das Skript pro Paket Manifest, Layout, Dateianzahl und Größen. Es vergleicht SHA-256-Prüfsummen mit der Installation in `D:\fsim\AddOns`. Bei Änderungen ersetzt es den jeweiligen BearAir-Paketordner vollständig und sichert den alten Stand unter `D:\fsim\BearAir-backups`. Bei einer geänderten Paketstruktur die erwartete Dateianzahl in `build-addons.js` überprüfen. Direkte SDK-Aufrufe außerhalb der Skripte lösen keine Installation aus.

`Grafik/` enthält das Bärenlogo, die Tatze und die Schriftzüge. Laboria nutzt `Entwurf.png` als Vorlage für Auswahlbilder. Vespers Schriftzüge entstehen lokal aus SVG in `lettering.js`.

Die Positivliste in `.gitignore` lässt nur ausdrücklich aufgeführte Dateien zu. Neue Quellen einzeln ergänzen und vor dem Commit mit `git status --short` prüfen. Originale, Modelle, Texturen, Vorschauen, SDK-Projekte, kompilierte Pakete und Archive bleiben lokal.
