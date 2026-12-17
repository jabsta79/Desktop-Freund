import Foundation
import AppKit
import CoreGraphics

// MARK: - Transparentes 60-FPS Desktop-Canvas (Flipped Top-Left Koordinaten)

@MainActor
public final class DeskMiiOverlayView: NSView {
    public let store: DeskMiiStore
    public let engine: DeskMiiEngine
    public var onRightClickBuddy: ((CGPoint) -> Void)?

    public private(set) var isDraggingBuddy: Bool = false
    private var mouseDownPoint: CGPoint = .zero
    private var didMoveDuringDrag: Bool = false

    public init(frame: CGRect, store: DeskMiiStore, engine: DeskMiiEngine) {
        self.store = store
        self.engine = engine
        super.init(frame: frame)
        self.wantsLayer = true
        self.layer?.backgroundColor = NSColor.clear.cgColor
    }

    required init?(coder: NSCoder) {
        fatalError("init(coder:) has not been implemented")
    }

    public override var isFlipped: Bool { true }
    public override var isOpaque: Bool { false }

    public override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }

    public override func draw(_ dirtyRect: NSRect) {
        guard let ctx = NSGraphicsContext.current?.cgContext else { return }
        ctx.clear(bounds)

        // 1. Boden-Essen
        for item in engine.floorFoods {
            let attrs: [NSAttributedString.Key: Any] = [
                .font: NSFont.systemFont(ofSize: 28)
            ]
            (item.food.emoji as NSString).draw(at: CGPoint(x: item.x - 16, y: item.y - 16), withAttributes: attrs)
        }

        // 2. Spielball
        if engine.ball.active {
            let rect = CGRect(x: engine.ball.x - 14, y: engine.ball.y - 14, width: 28, height: 28)
            ctx.setFillColor(NSColor.systemOrange.cgColor)
            ctx.fillEllipse(in: rect)
            ctx.setStrokeColor(NSColor(srgbRed: 1, green: 1, blue: 1, alpha: 0.85).cgColor)
            ctx.setLineWidth(2.0)
            ctx.strokeEllipse(in: rect)
        }

        // 3. 3D Nintendo Mii
        let pose = engine.makeRenderPose(store: store)
        DeskMiiRenderer.drawBuddy(in: ctx, profile: store.state.profile, pose: pose)

        // 4. Seifenblasen (Schwamm-Modus)
        for b in engine.bubbles {
            let rect = CGRect(x: b.x - b.radius, y: b.y - b.radius, width: b.radius * 2, height: b.radius * 2)
            ctx.setFillColor(NSColor(srgbRed: 0.2, green: 0.85, blue: 1.0, alpha: CGFloat(0.28 * b.life)).cgColor)
            ctx.fillEllipse(in: rect)
            ctx.setStrokeColor(NSColor(srgbRed: 1, green: 1, blue: 1, alpha: CGFloat(0.8 * b.life)).cgColor)
            ctx.setLineWidth(1.5)
            ctx.strokeEllipse(in: rect)
        }

        // 5. Sprechblase über dem Mii
        if engine.speechTimer > 0 && !engine.speechText.isEmpty {
            drawSpeechBubble(in: ctx, text: engine.speechText)
        }

        // 6. Schwamm-Hinweis am Cursor-Bereich wenn aktiv
        if engine.spongeMode {
            let badgeText = "🧼 Schwamm aktiv (über Mii rubbeln · Rechtsklick zum Beenden)"
            drawTopPill(in: ctx, text: badgeText, centerX: bounds.width * 0.5, topY: engine.metrics.menuBarBottomY + 14)
        }
    }

    private func drawSpeechBubble(in ctx: CGContext, text: String) {
        let font = NSFont.systemFont(ofSize: 13, weight: .semibold)
        let attrs: [NSAttributedString.Key: Any] = [
            .font: font,
            .foregroundColor: NSColor(srgbRed: 0.10, green: 0.14, blue: 0.22, alpha: 1)
        ]
        let ns = text as NSString
        let textSize = ns.size(withAttributes: attrs)
        let padX: CGFloat = 14
        let padY: CGFloat = 8
        let bubbleW = min(310, textSize.width + padX * 2)
        let bubbleH = textSize.height + padY * 2

        let bx = min(max(18, engine.x - bubbleW * 0.5), bounds.width - bubbleW - 18)
        let by = max(engine.metrics.menuBarBottomY + 12, engine.feetY - 156 - bubbleH)
        let rect = CGRect(x: bx, y: by, width: bubbleW, height: bubbleH)

        ctx.saveGState()
        ctx.setShadow(offset: CGSize(width: 0, height: 4), blur: 10, color: NSColor(srgbRed: 0, green: 0, blue: 0, alpha: 0.22).cgColor)
        let path = CGPath(roundedRect: rect, cornerWidth: 12, cornerHeight: 12, transform: nil)
        ctx.setFillColor(NSColor(srgbRed: 0.99, green: 0.99, blue: 1.0, alpha: 0.96).cgColor)
        ctx.addPath(path)
        ctx.fillPath()
        ctx.restoreGState()

        ctx.setStrokeColor(NSColor(srgbRed: 0.78, green: 0.84, blue: 0.90, alpha: 1).cgColor)
        ctx.setLineWidth(1.2)
        ctx.addPath(path)
        ctx.strokePath()

        ns.draw(in: CGRect(x: bx + padX, y: by + padY, width: bubbleW - padX * 2, height: textSize.height + 2), withAttributes: attrs)
    }

    private func drawTopPill(in ctx: CGContext, text: String, centerX: CGFloat, topY: CGFloat) {
        let attrs: [NSAttributedString.Key: Any] = [
            .font: NSFont.systemFont(ofSize: 12, weight: .bold),
            .foregroundColor: NSColor(srgbRed: 0.05, green: 0.20, blue: 0.30, alpha: 1)
        ]
        let ns = text as NSString
        let size = ns.size(withAttributes: attrs)
        let rect = CGRect(x: centerX - size.width * 0.5 - 14, y: topY, width: size.width + 28, height: size.height + 12)
        let path = CGPath(roundedRect: rect, cornerWidth: 14, cornerHeight: 14, transform: nil)
        ctx.setFillColor(NSColor(srgbRed: 0.82, green: 0.96, blue: 1.0, alpha: 0.95).cgColor)
        ctx.addPath(path)
        ctx.fillPath()
        ctx.setStrokeColor(NSColor(srgbRed: 0.14, green: 0.68, blue: 0.86, alpha: 0.85).cgColor)
        ctx.setLineWidth(1.3)
        ctx.addPath(path)
        ctx.strokePath()
        ns.draw(at: CGPoint(x: rect.minX + 14, y: rect.minY + 6), withAttributes: attrs)
    }

    // MARK: - Maus-Interaktion direkt auf dem Mii

    public override func mouseDown(with event: NSEvent) {
        let pt = convert(event.locationInWindow, from: nil)
        mouseDownPoint = pt
        didMoveDuringDrag = false

        if engine.spongeMode {
            engine.scrubAt(point: pt, store: store)
            return
        }

        if engine.buddyHitRect().contains(pt) {
            isDraggingBuddy = true
            engine.beginDragBuddy(at: pt)
        }
    }

    public override func mouseDragged(with event: NSEvent) {
        let pt = convert(event.locationInWindow, from: nil)
        if engine.spongeMode {
            engine.scrubAt(point: pt, store: store)
            return
        }
        guard isDraggingBuddy else { return }
        if hypot(pt.x - mouseDownPoint.x, pt.y - mouseDownPoint.y) > 4 {
            didMoveDuringDrag = true
        }
        engine.dragBuddy(to: pt)
    }

    public override func mouseUp(with event: NSEvent) {
        if engine.spongeMode { return }
        guard isDraggingBuddy else { return }
        isDraggingBuddy = false
        if !didMoveDuringDrag {
            // Kurzer Klick = Streicheln!
            store.pet()
            engine.aiState = engine.feetY < engine.metrics.dockTopY - 8
                ? .falling(chainedClimbWindowID: nil, chainedClimbSide: nil)
                : .idle
            engine.say("Hehe, vergelt's Gott! (+XP)")
        } else {
            engine.releaseBuddy()
        }
    }

    public override func rightMouseDown(with event: NSEvent) {
        let pt = convert(event.locationInWindow, from: nil)
        if engine.spongeMode {
            engine.spongeMode = false
            engine.say("Schwamm wieder wegpackt, basst scho!")
            return
        }
        onRightClickBuddy?(pt)
    }
}
