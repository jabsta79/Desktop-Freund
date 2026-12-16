# DeskMii für macOS — Echtes transparentes Desktop-Overlay

Dein 3D-Nintendo-Mii läuft **komplett transparent** auf deinem echten MacBook-Desktop, läuft auf deinem echten macOS-Dock entlang, **klettert selbstständig auf echte Mac-Fenster** (Safari, Finder, Notizen, Chrome usw.), fällt runter wenn du ein Fenster schließt und erkennt sogar, wenn du tippst!

---

## Schnellstart (ohne Xcode, in 20 Sekunden)

1. Entpacke **`DeskMii-macOS-Swift.zip`** per Doppelklick im Finder.
2. Öffne den Ordner `DeskMii-macOS-Swift`.
3. Klicke mit **Rechtsklick → Öffnen** auf **`DeskMii-Starten.command`** (beim allerersten Mal fragt macOS wegen unbekanntem Entwickler – einfach auf **„Öffnen“** klicken).
   - *Falls macOS beim ersten Mal sagt, die Datei habe keine Ausführungsrechte:* Terminal öffnen, `chmod +x ` eintippen, `DeskMii-Starten.command` ins Terminal ziehen, Enter drücken, danach einfach doppelklicken.
   - *Falls Swift noch nicht installiert ist:* Das Skript startet automatisch Apples kostenlose **Command Line Tools** (kein großes Xcode nötig!).
4. Nach ca. 15 Sekunden startet **`DeskMii.app`** automatisch – ab dem zweiten Mal kannst du einfach direkt **`DeskMii.app`** doppelklicken (oder in deinen **Programme**-Ordner ziehen)!

---

## Optionale macOS-Berechtigungen (für 100 % Funktionen)

- **Echte Fenster erkennen & hochklettern:** Funktioniert auf macOS **sofort out-of-the-box**!
- **Tipp-Erkennung (Arbeitsanimation + 4 $ pro Tick beim Schreiben in anderen Apps):**
  - Öffne **Systemeinstellungen → Datenschutz & Sicherheit → Bedienungshilfen** und aktiviere **DeskMii** (falls gewünscht).
  - Hinweis: DeskMii liest niemals, *was* du tippst – es erkennt nur, *dass* gerade getippt wird.

---

## Steuerung

- **Links-Klick auf den Mii:** Streicheln (+Spaß & XP)
- **Ziehen & Werfen:** Mii hochheben und über den Desktop werfen
- **Rechtsklick auf den Mii:** Großes, übersichtliches Aktionsmenü (Pflege, Essen, Klettern, Wii Mii-Kanal)
- **Kompaktes Status-HUD oben rechts:** Zeigt nur die 4 Statusbalken (aufklappbar für Schwamm, Ball, Schlafen, Essen & Mii-Kanal)
- **Menüleiste oben (macOS):** Jederzeit erreichbar für HUD ein/aus, Wii Mii-Kanal, Essen-Shop & Beenden
