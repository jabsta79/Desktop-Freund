import Foundation
import AppKit
import CoreGraphics
import ApplicationServices

// MARK: - Echte macOS-Fenster (Safari, Finder, Notizen usw.) via CoreGraphics auslesen

public struct MacWindowInfo: Identifiable, Equatable, Sendable {
    public let id: CGWindowID
    public let ownerName: String
    public let title: String
    public let frame: CGRect // Top-Left Display-Koordinaten (Y wächst nach unten)
    public let zOrder: Int   // 0 = vorderstes Fenster
}

public struct MacScreenMetrics: Sendable {
    public let screenFrame: CGRect      // AppKit NSScreen.frame
    public let width: CGFloat
    public let height: CGFloat
    public let dockTopY: CGFloat        // Top-Left Y-Koordinate der echten macOS Dock-Oberkante
    public let menuBarBottomY: CGFloat  // Top-Left Y-Koordinate der macOS Menüleisten-Unterkante
}

public enum MacWindowTracker {
    private static let ignoredOwners: Set<String> = [
        "Window Server",
        "Dock",
        "SystemUIServer",
        "Control Center",
        "Notification Center",
        "Spotlight",
        "Wallpaper",
        "TextInputMenuAgent",
        "DeskMii",
        "DeskMiiMac"
    ]

    /// Liest Bildschirmgröße, echte macOS Dock-Höhe und Menüleisten-Höhe des Hauptbildschirms aus
    public static func currentScreenMetrics() -> MacScreenMetrics {
        let screen = NSScreen.screens.first ?? NSScreen.main
        let full = screen?.frame ?? CGRect(x: 0, y: 0, width: 1440, height: 900)
        let visible = screen?.visibleFrame ?? CGRect(x: 0, y: 64, width: 1440, height: 812)

        // In AppKit ist Y=0 ganz unten. Für Top-Left Koordinaten: topY = full.height - appKitY
        let dockHeightBottom = max(4, visible.minY - full.minY)
        let dockTopY = full.height - dockHeightBottom
        let menuBarHeight = max(24, full.maxY - visible.maxY)

        return MacScreenMetrics(
            screenFrame: full,
            width: full.width,
            height: full.height,
            dockTopY: dockTopY,
            menuBarBottomY: menuBarHeight
        )
    }

    /// Liest alle echten sichtbaren App-Fenster auf dem Desktop (vorn nach hinten sortiert!)
    public static func fetchVisibleWindows(metrics: MacScreenMetrics) -> [MacWindowInfo] {
        let myPID = ProcessInfo.processInfo.processIdentifier
        let options: CGWindowListOption = [.optionOnScreenOnly, .excludeDesktopElements]
        guard let rawList = CGWindowListCopyWindowInfo(options, kCGNullWindowID) as? [[String: Any]] else {
            return []
        }

        var result: [MacWindowInfo] = []
        var zOrder = 0

        for entry in rawList {
            guard let layer = entry[kCGWindowLayer as String] as? Int, layer == 0 else { continue }
            guard let ownerPID = entry[kCGWindowOwnerPID as String] as? Int32, ownerPID != myPID else { continue }
            guard let ownerName = entry[kCGWindowOwnerName as String] as? String else { continue }
            if ignoredOwners.contains(ownerName) { continue }

            let alpha = (entry[kCGWindowAlpha as String] as? Double) ?? 1.0
            guard alpha > 0.05 else { continue }

            guard let boundsDict = entry[kCGWindowBounds as String] as? NSDictionary,
                  let bounds = CGRect(dictionaryRepresentation: boundsDict) else {
                continue
            }

            // Winzige Hilfsfenster / Menüs ignorieren
            guard bounds.width >= 160 && bounds.height >= 110 else { continue }

            // Desktop-Hintergrundfenster von Finder ausfiltern
            if ownerName == "Finder" && bounds.width >= metrics.width - 10 && bounds.height >= metrics.height - 30 {
                continue
            }

            // Nur Fenster auf dem Hauptbildschirm berücksichtigen
            let displayRect = CGRect(x: 0, y: 0, width: metrics.width, height: metrics.height)
            guard bounds.intersects(displayRect) else { continue }

            // Fenster-Kanten sauber an Bildschirmgrenzen klammern
            let clamped = bounds.intersection(displayRect)
            guard clamped.width >= 120 && clamped.height >= 80 else { continue }

            let windowID = (entry[kCGWindowNumber as String] as? CGWindowID) ?? 0
            let title = (entry[kCGWindowName as String] as? String) ?? ""

            result.append(MacWindowInfo(
                id: windowID,
                ownerName: ownerName,
                title: title,
                frame: clamped,
                zOrder: zOrder
            ))
            zOrder += 1
        }

        return result
    }
}

// MARK: - Globaler Tipp-Monitor (Nur Zeitstempel — liest niemals Inhalte!)

@MainActor
public final class GlobalTypingMonitor {
    private var globalMonitor: Any?
    private var localMonitor: Any?
    public private(set) var lastKeystrokeTime: Date = .distantPast
    public var hasAccessibilityPermission: Bool { AXIsProcessTrusted() }

    public init() {}

    public func start() {
        stop()
        // Globaler Monitor für Tippen in fremden Apps (Safari, Notes, Word, Code...)
        globalMonitor = NSEvent.addGlobalMonitorForEvents(matching: .keyDown) { [weak self] _ in
            Task { @MainActor in
                self?.lastKeystrokeTime = Date()
            }
        }
        // Lokaler Monitor für Tippen innerhalb von DeskMii
        localMonitor = NSEvent.addLocalMonitorForEvents(matching: .keyDown) { [weak self] event in
            self?.lastKeystrokeTime = Date()
            return event
        }
    }

    public func stop() {
        if let g = globalMonitor { NSEvent.removeMonitor(g); globalMonitor = nil }
        if let l = localMonitor { NSEvent.removeMonitor(l); localMonitor = nil }
    }

    /// True solange der Nutzer aktiv schreibt (bleibt konsequent während des Tippens aktiv)
    public func isActivelyTyping(now: Date = Date()) -> Bool {
        now.timeIntervalSince(lastKeystrokeTime) <= 2.3
    }

    public func requestAccessibilityPrompt() {
        let key = kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String
        let options = [key: true] as CFDictionary
        _ = AXIsProcessTrustedWithOptions(options)
    }
}
