import Foundation
import AppKit
import SwiftUI

// MARK: - Transparent Click-Through Floating Panel

private final class OverlayPanel: NSPanel {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
}

private final class FloatingHudPanel: NSPanel {
    override var canBecomeKey: Bool { true }
    override var canBecomeMain: Bool { false }
}

// MARK: - macOS Application Entry Point

@main
public struct DeskMiiMacMain {
    public static func main() {
        let app = NSApplication.shared
        let delegate = DeskMiiAppDelegate()
        app.delegate = delegate
        app.setActivationPolicy(.accessory)
        withExtendedLifetime(delegate) {
            app.run()
        }
    }
}

@MainActor
public final class DeskMiiAppDelegate: NSObject, NSApplicationDelegate {
    private let store = DeskMiiStore()
    private let engine = DeskMiiEngine()

    private var overlayPanel: OverlayPanel!
    private var overlayView: DeskMiiOverlayView!
    private var hudPanel: FloatingHudPanel!
    private var statusItem: NSStatusItem?

    private var studioWindow: NSWindow?
    private var foodWindow: NSWindow?
    private var actionsWindow: NSWindow?

    private var renderTimer: Timer?

    public func applicationDidFinishLaunching(_ notification: Notification) {
        setupOverlayWindow()
        setupFloatingHud()
        setupMenuBarItem()

        engine.startLoop(store: store)
        startRenderAndHitTestTimer()

        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleScreenChange),
            name: NSApplication.didChangeScreenParametersNotification,
            object: nil
        )
    }

    public func applicationWillTerminate(_ notification: Notification) {
        renderTimer?.invalidate()
        engine.stopLoop()
        store.persist()
    }

    // MARK: - Transparent Full-Screen Desktop Overlay

    private func setupOverlayWindow() {
        let metrics = engine.metrics
        let panel = OverlayPanel(
            contentRect: metrics.screenFrame,
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: false
        )
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = false
        panel.level = .floating
        panel.ignoresMouseEvents = true
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]

        let view = DeskMiiOverlayView(
            frame: CGRect(origin: .zero, size: metrics.screenFrame.size),
            store: store,
            engine: engine
        )
        view.onRightClickBuddy = { [weak self] _ in
            self?.openActionsWindow()
        }

        panel.contentView = view
        panel.orderFrontRegardless()

        self.overlayPanel = panel
        self.overlayView = view
    }

    // MARK: - Nested Floating 4-Bar HUD (Top-Right)

    private func setupFloatingHud() {
        let hudView = FloatingHudView(
            store: store,
            engine: engine,
            onOpenFood: { [weak self] in self?.openFoodWindow() },
            onOpenStudio: { [weak self] in self?.openStudioWindow() },
            onOpenActions: { [weak self] in self?.openActionsWindow() },
            onResizeHud: { [weak self] expanded in self?.positionHudPanel(expanded: expanded) }
        )

        let hosting = NSHostingView(rootView: hudView)
        let panel = FloatingHudPanel(
            contentRect: CGRect(x: 0, y: 0, width: 416, height: 64),
            styleMask: [.borderless, .nonactivatingPanel],
            backing: .buffered,
            defer: false
        )
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = false
        panel.level = .floating
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        panel.contentView = hosting

        self.hudPanel = panel
        positionHudPanel(expanded: false)
        if store.state.showFloatingHud {
            panel.orderFrontRegardless()
        }
    }

    private func positionHudPanel(expanded: Bool) {
        guard let panel = hudPanel else { return }
        let screen = NSScreen.screens.first ?? NSScreen.main
        let full = screen?.frame ?? CGRect(x: 0, y: 0, width: 1440, height: 900)
        let visible = screen?.visibleFrame ?? full
        let width: CGFloat = 416
        let height: CGFloat = expanded ? 186 : 64
        let originX = full.maxX - width - 14
        let originY = visible.maxY - height - 10
        panel.setFrame(CGRect(x: originX, y: originY, width: width, height: height), display: true)
    }

    // MARK: - 60-FPS Redraw + Smart Click-Through Hit Testing

    private func startRenderAndHitTestTimer() {
        renderTimer?.invalidate()
        renderTimer = Timer.scheduledTimer(withTimeInterval: 1.0 / 60.0, repeats: true) { [weak self] _ in
            Task { @MainActor in
                self?.tickOverlay()
            }
        }
    }

    private func tickOverlay() {
        overlayView.needsDisplay = true

        // Dynamischer Klick-Durchlass:
        // Überall auf dem Desktop gehen Klicks 100% an Safari/Finder/Notes durch.
        // Nur direkt über dem Mii (oder beim Ziehen / Schwamm) fängt DeskMii die Maus ab!
        if overlayView.isDraggingBuddy {
            overlayPanel.ignoresMouseEvents = false
            return
        }

        let mouseGlobal = NSEvent.mouseLocation
        let screenFrame = engine.metrics.screenFrame
        let localX = mouseGlobal.x - screenFrame.minX
        let localY = screenFrame.height - (mouseGlobal.y - screenFrame.minY)
        let cursorTopLeft = CGPoint(x: localX, y: localY)

        let overBuddy = engine.buddyHitRect().contains(cursorTopLeft)
        let shouldCapture = overBuddy || (engine.spongeMode && hypot(cursorTopLeft.x - engine.x, cursorTopLeft.y - (engine.feetY - 64)) < 90)
        overlayPanel.ignoresMouseEvents = !shouldCapture
    }

    @objc private func handleScreenChange() {
        engine.refreshScreenMetrics(resetPosition: false)
        overlayPanel.setFrame(engine.metrics.screenFrame, display: true)
        overlayView.frame = CGRect(origin: .zero, size: engine.metrics.screenFrame.size)
        positionHudPanel(expanded: false)
    }

    // MARK: - macOS Menu Bar Icon

    private func setupMenuBarItem() {
        let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        if let button = item.button {
            button.title = "DeskMii"
            button.image = NSImage(systemSymbolName: "face.smiling.inverse", accessibilityDescription: "DeskMii")
            button.imagePosition = .imageLeading
        }

        let menu = NSMenu()
        menu.addItem(makeItem("Aktionsmenü öffnen", action: #selector(menuOpenActions)))
        menu.addItem(makeItem("Essen-Shop", action: #selector(menuOpenFood)))
        menu.addItem(makeItem("Wii Mii-Kanal (Anpassen)", action: #selector(menuOpenStudio)))
        menu.addItem(.separator())
        menu.addItem(makeItem("Auf vorderstes Fenster klettern", action: #selector(menuClimb)))
        menu.addItem(makeItem("Runter aufs Dock", action: #selector(menuDescend)))
        menu.addItem(makeItem("Ball werfen", action: #selector(menuBall)))
        menu.addItem(makeItem("Schwamm-Modus umschalten", action: #selector(menuSponge)))
        menu.addItem(makeItem("Schlafen / Aufwecken", action: #selector(menuSleep)))
        menu.addItem(.separator())
        menu.addItem(makeItem("Status-HUD ein-/ausblenden", action: #selector(menuToggleHud)))
        menu.addItem(makeItem("Tipp-Erkennung (Bedienungshilfen)…", action: #selector(menuRequestAccessibility)))
        menu.addItem(.separator())
        menu.addItem(makeItem("DeskMii beenden", action: #selector(menuQuit)))

        item.menu = menu
        self.statusItem = item
    }

    private func makeItem(_ title: String, action: Selector) -> NSMenuItem {
        let item = NSMenuItem(title: title, action: action, keyEquivalent: "")
        item.target = self
        return item
    }

    @objc private func menuOpenActions() { openActionsWindow() }
    @objc private func menuOpenFood() { openFoodWindow() }
    @objc private func menuOpenStudio() { openStudioWindow() }
    @objc private func menuClimb() { engine.triggerClimbNearestWindow() }
    @objc private func menuDescend() { engine.descendToDock() }
    @objc private func menuBall() { engine.throwBall() }
    @objc private func menuSponge() { engine.spongeMode.toggle() }
    @objc private func menuSleep() {
        store.toggleSleep()
        engine.say(store.state.isSleeping ? "Gute Nacht… zZz" : "Wieder wach!")
    }
    @objc private func menuToggleHud() {
        store.state.showFloatingHud.toggle()
        store.persist()
        if store.state.showFloatingHud {
            hudPanel.orderFrontRegardless()
        } else {
            hudPanel.orderOut(nil)
        }
    }
    @objc private func menuRequestAccessibility() {
        engine.typingMonitor.requestAccessibilityPrompt()
    }
    @objc private func menuQuit() {
        NSApp.terminate(nil)
    }

    // MARK: - Studio, Food Shop & Right-Click Action Windows

    private func openStudioWindow() {
        if let existing = studioWindow {
            existing.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
            return
        }
        let view = WiiMiiStudioView(store: store) { [weak self] in
            self?.studioWindow?.close()
            self?.studioWindow = nil
        }
        let win = NSWindow(
            contentRect: CGRect(x: 0, y: 0, width: 840, height: 580),
            styleMask: [.titled, .closable, .resizable],
            backing: .buffered,
            defer: false
        )
        win.title = "DeskMii — Wii Mii-Kanal"
        win.isReleasedWhenClosed = false
        win.contentView = NSHostingView(rootView: view)
        win.center()
        win.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        self.studioWindow = win
    }

    private func openFoodWindow() {
        if let existing = foodWindow {
            existing.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
            return
        }
        let view = FoodShopPanelView(store: store, engine: engine) { [weak self] in
            self?.foodWindow?.close()
            self?.foodWindow = nil
        }
        let win = NSWindow(
            contentRect: CGRect(x: 0, y: 0, width: 540, height: 390),
            styleMask: [.titled, .closable],
            backing: .buffered,
            defer: false
        )
        win.title = "DeskMii — Essen-Shop"
        win.isReleasedWhenClosed = false
        win.contentView = NSHostingView(rootView: view)
        win.center()
        win.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        self.foodWindow = win
    }

    private func openActionsWindow() {
        if let existing = actionsWindow {
            existing.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
            return
        }
        let view = SpaciousActionMenuView(
            store: store,
            engine: engine,
            onOpenFood: { [weak self] in self?.openFoodWindow() },
            onOpenStudio: { [weak self] in self?.openStudioWindow() },
            onClose: { [weak self] in
                self?.actionsWindow?.close()
                self?.actionsWindow = nil
            }
        )
        let win = NSWindow(
            contentRect: CGRect(x: 0, y: 0, width: 520, height: 470),
            styleMask: [.titled, .closable],
            backing: .buffered,
            defer: false
        )
        win.title = "DeskMii — Aktionen"
        win.isReleasedWhenClosed = false
        win.contentView = NSHostingView(rootView: view)
        win.center()
        win.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        self.actionsWindow = win
    }
}
