# DeskMii für iPad (Natives Swift / SwiftUI) – Komplette Anleitung

## Wichtiger ehrlicher Hinweis zu iPadOS (vorab)
Apple erlaubt auf einem normalen iPad (ohne Jailbreak) **keiner App**, sich wie unter Windows transparent und durchklickbar frei über den Homescreen oder fremde Apps zu legen oder fremde Fensterpositionen auszulesen.

Deshalb nutzt dieses saubere Swift-Projekt **alle 3 offiziellen Apple-Möglichkeiten gleichzeitig**:
1. **Interaktives iPad Homescreen-Widget (`WidgetKit` + `AppIntents`, iPadOS 17+)**: Dein 3D-Mii wohnt direkt auf deinem iPad-Homescreen (Small, Medium, Large & iPad ExtraLarge) – inklusive direkter Buttons zum **Füttern, Waschen, Streicheln & Schlafen** direkt vom Homescreen!
2. **Schwebender Picture-in-Picture (PiP) Modus**: Ein Tipp auf **„Schweben“** startet ein kleines schwebendes Live-Fenster mit deinem Mii, das **über dem iPad-Homescreen und über Safari, YouTube, GoodNotes usw.** sichtbar bleibt.
3. **Volle native SwiftUI iPad-App (inkl. Slide Over, Split View & Stage Manager)**: 60-FPS-Physik, verschieb- & schließbare Fenster mit Kletter-Priorität & realistischem Herunterfallen, plastischer 3D-Nintendo-Mii-Renderer (Augenringe, Dreck, Bauchgrummeln, automatische Ärmel, 10 Ära-Outfits inkl. Baggy Jeans), Wii-Mii-Maker-Studio, Essens-Shop (Direkt-Essen oder Boden-Wurf), Schwamm und Ball.

---

## Weg A: Vollversion mit Homescreen-Widget + PiP + App (mit Mac & Xcode – kostenlos)

### Voraussetzungen
- Ein Mac mit **Xcode 15.4 oder neuer** (kostenlos im Mac App Store).
- Ein iPad mit **iPadOS 17.0 oder neuer** + USB-Kabel.
- Deine normale **Apple-ID** (kostenlos, kein 99-$-Account nötig!).

### Schritt 1: Auf dem iPad den Entwicklermodus einschalten (einmalig)
1. Verbinde dein iPad per USB-Kabel mit dem Mac und tippe am iPad auf **„Vertrauen“**.
2. Öffne auf dem iPad **Einstellungen → Datenschutz & Sicherheit → Entwicklermodus** (ganz unten) und schalte ihn **EIN** (iPad startet kurz neu).

### Schritt 2: Xcode-Projekt automatisch erstellen (1 Klick)
1. Entpacke `DeskMii-iPad-Swift.zip` auf deinem Mac.
2. Öffne den Ordner `DeskMii-Xcode`.
3. Doppelklicke auf **`setup-xcode.command`** (falls macOS fragt: Rechtsklick → **Öffnen**).
   - Das Skript erzeugt automatisch `DeskMii.xcodeproj` (mit beiden Targets: App + Homescreen-Widget) und öffnet es direkt in Xcode!

*(Falls du kein Homebrew hast und `setup-xcode.command` nicht nutzen willst, siehe „Manuelle Xcode-Einrichtung“ ganz unten – dauert 3 Minuten.)*

### Schritt 3: Signieren & aufs iPad installieren (30 Sekunden)
1. Melde dich in Xcode an: Menü **Xcode → Settings → Accounts → + → Apple ID**.
2. Klicke links in Xcode ganz oben auf das blaue Projekt **DeskMii**.
3. Wähle Target **`DeskMiiApp`** → Reiter **Signing & Capabilities**:
   - Haken bei **Automatically manage signing** setzen.
   - Bei **Team** deine Apple-ID auswählen.
   - Bei **Bundle Identifier** etwas Einzigartiges eintragen, z. B. `com.deinname.deskmii`.
4. Wähle Target **`DeskMiiWidget`** → Reiter **Signing & Capabilities**:
   - Dasselbe **Team** auswählen.
   - Bei **Bundle Identifier** exakt `<App-ID>.widget` eintragen, z. B. `com.deinname.deskmii.widget`.
5. Oben in der Xcode-Leiste als Ziel dein **angeschlossenes iPad** auswählen und auf **Play (▶ / Cmd+R)** drücken!

### Schritt 4: App auf dem iPad vertrauen & Widget auf den Homescreen legen
1. Beim ersten Start sagt das iPad eventuell „Nicht vertrauenswürdiger Entwickler“:
   - Öffne am iPad **Einstellungen → Allgemein → VPN & Geräteverwaltung** → tippe auf deine Apple-ID → **Vertrauen**.
2. Öffne **DeskMii** auf dem iPad (damit das System die Widget-Erweiterung registriert).
3. Gehe auf deinen **iPad-Homescreen**, halte eine freie Stelle gedrückt → oben links auf **„+“** → suche nach **DeskMii** → wähle **Small, Medium, Large oder ExtraLarge** → **Widget hinzufügen**!
4. Für den **schwebenden Modus über anderen Apps**: Tippe in DeskMii unten im Dock auf **„Schweben“** und wische dann hoch zum Homescreen – dein Mii schwebt im PiP-Fenster einfach mit!

*(Hinweis zu App Groups: Mit einer kostenlosen Apple-ID sperrt Apple systemseitig „App Groups“, daher läuft das Projekt ab Werk ohne App-Groups-Zwang und kompiliert sofort fehlerfrei. Wenn du einen bezahlten Apple Developer Account hast, kannst du bei beiden Targets unter Signing & Capabilities einfach `+ Capability → App Groups` hinzufügen und `group.com.deskmii.ipad.shared` anhaken – dann synchronisieren sich App und Homescreen-Widget sogar live über gemeinsame Outfits!)*

---

## Weg B: OHNE Mac – direkt auf dem iPad mit „Swift Playgrounds“

Wenn du keinen Mac hast, kannst du die komplette iPad-App (inkl. 3D-Mii, Wii-Mii-Kanal, Fenster-Klettern & PiP-Schweben) direkt auf dem iPad starten:
1. Lade die kostenlose Apple-App **Swift Playgrounds** aus dem iPad App Store.
2. Entpacke `DeskMii-iPad-Swift.zip` in der **Dateien-App** auf deinem iPad.
3. Tippe im entpackten Ordner auf **`DeskMii-Playgrounds.swiftpm`** – es öffnet sich direkt in Swift Playgrounds.
4. Tippe oben rechts auf **Play (▶)** – fertig!
*(Hinweis: Das Homescreen-Widget erfordert Apple-bedingt zwingend Xcode über Weg A.)*

---

## Manuelle Xcode-Einrichtung (falls ohne `setup-xcode.command`)
1. Xcode öffnen → **File → New → Project → iOS → App** → Name: `DeskMii`, Interface: **SwiftUI**, Language: **Swift**, Minimum Deployments: **iOS 17.0**.
2. Ziehe alle Dateien aus `Shared/` und `DeskMiiApp/` (außer `Info.plist` / `.entitlements`) in dein App-Target (Haken bei „Copy items if needed“).
3. Im App-Target unter **Signing & Capabilities → + Capability → Background Modes** → Haken bei **Audio, AirPlay, and Picture in Picture** (für den schwebenden PiP-Modus).
4. **File → New → Target → Widget Extension** → Name: `DeskMiiWidget` (ohne „Include Live Activity“ / „Include Configuration App Intent“).
5. Ersetze den Inhalt der erzeugten Widget-Swift-Datei mit `DeskMiiWidget/DeskMiiWidget.swift` und hake bei allen 4 Dateien im Ordner `Shared/` im rechten File Inspector (**Target Membership**) **beide** Targets (`DeskMii` und `DeskMiiWidget`) an.
6. **Cmd+R** drücken – fertig!
