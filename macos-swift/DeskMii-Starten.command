#!/bin/bash
set -e

cd "$(dirname "$0")"

echo "=========================================="
echo "  DeskMii für macOS — Automatischer Start"
echo "=========================================="
echo ""

if ! command -v swift >/dev/null 2>&1; then
  echo "Apples Swift-Werkzeuge (Command Line Tools) sind noch nicht installiert."
  echo "Starte den offiziellen Apple-Installer (einmalig, ca. 2 Minuten)..."
  xcode-select --install || true
  echo ""
  echo "Bitte führe 'DeskMii-Starten.command' nach der Installation einfach noch einmal aus!"
  read -r -p "Drücke Enter zum Schließen..."
  exit 1
fi

echo "1/3 Kompiliere natives macOS-Overlay (dauert beim ersten Mal ca. 10-20 Sek.)..."
swift build -c release

BIN_PATH=".build/release/DeskMiiMac"
APP_BUNDLE="DeskMii.app"

echo "2/3 Erstelle echte macOS App ($APP_BUNDLE)..."
rm -rf "$APP_BUNDLE"
mkdir -p "$APP_BUNDLE/Contents/MacOS"
mkdir -p "$APP_BUNDLE/Contents/Resources"
cp "$BIN_PATH" "$APP_BUNDLE/Contents/MacOS/DeskMiiMac"
chmod +x "$APP_BUNDLE/Contents/MacOS/DeskMiiMac"

cat > "$APP_BUNDLE/Contents/Info.plist" << 'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleDevelopmentRegion</key>
    <string>de</string>
    <key>CFBundleDisplayName</key>
    <string>DeskMii</string>
    <key>CFBundleExecutable</key>
    <string>DeskMiiMac</string>
    <key>CFBundleIdentifier</key>
    <string>com.deskmii.macos.overlay</string>
    <key>CFBundleInfoDictionaryVersion</key>
    <string>6.0</string>
    <key>CFBundleName</key>
    <string>DeskMii</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>CFBundleShortVersionString</key>
    <string>1.0</string>
    <key>CFBundleVersion</key>
    <string>1</string>
    <key>LSMinimumSystemVersion</key>
    <string>13.0</string>
    <key>LSUIElement</key>
    <true/>
    <key>NSHighResolutionCapable</key>
    <true/>
    <key>NSPrincipalClass</key>
    <string>NSApplication</string>
</dict>
</plist>
EOF

echo "3/3 Starte DeskMii direkt über deinem Desktop..."
open "$APP_BUNDLE"

echo ""
echo "Fertig! Dein Mii läuft jetzt transparent auf deinem MacBook-Desktop."
echo "Tipp: Ab sofort kannst du einfach direkt 'DeskMii.app' starten (oder in 'Programme' ziehen)."
echo "Steuerung: Rechtsklick auf den Mii oder das Mii-Symbol oben in der Menüleiste."
echo ""
