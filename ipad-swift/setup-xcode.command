#!/bin/bash
set -e

cd "$(dirname "$0")"

echo "=========================================="
echo "   DeskMii iPad (Swift) - Xcode Setup"
echo "=========================================="
echo ""

if ! command -v xcodebuild >/dev/null 2>&1; then
  echo "[FEHLER] Xcode ist nicht installiert. Bitte lade Xcode kostenlos aus dem Mac App Store."
  exit 1
fi

if ! command -v xcodegen >/dev/null 2>&1; then
  if command -v brew >/dev/null 2>&1; then
    echo "[1/2] Installiere XcodeGen via Homebrew..."
    brew install xcodegen
  else
    echo "[INFO] XcodeGen ist nicht installiert und Homebrew wurde nicht gefunden."
    echo "Du hast zwei einfache Optionen:"
    echo "  1) Homebrew installieren (https://brew.sh) und dieses Skript nochmal starten."
    echo "  2) Oder Xcode direkt öffnen und den 5-Minuten-Schritten in ANLEITUNG-IPAD.md folgen."
    exit 1
  fi
fi

echo "[2/2] Erstelle DeskMii.xcodeproj (App + iPad Homescreen-Widget)..."
xcodegen generate

echo ""
echo "Fertig! Öffne DeskMii.xcodeproj in Xcode..."
open DeskMii.xcodeproj
