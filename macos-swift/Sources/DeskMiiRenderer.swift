import Foundation
import AppKit
import CoreGraphics

// MARK: - Render Pose Parameters

public struct MiiRenderPose: Sendable {
    public var x: CGFloat = 0
    public var feetY: CGFloat = 0
    public var scale: CGFloat = 1.0
    public var facing: CGFloat = 1.0 // 1 = rechts, -1 = links
    public var walkPhase: CGFloat = 0
    public var speedRatio: CGFloat = 0
    public var time: Double = 0
    public var isClimbing: Bool = false
    public var isSitting: Bool = false
    public var isSleeping: Bool = false
    public var isPickedUp: Bool = false
    public var isWorking: Bool = false
    public var isBlinking: Bool = false
    public var needs: NeedsState = NeedsState()

    public init() {}
}

// MARK: - Safe macOS Color & Path Helpers

public enum MiiColor {
    public static func nsColor(hex: String, alpha: CGFloat = 1.0) -> NSColor {
        var cleaned = hex.trimmingCharacters(in: .whitespacesAndNewlines)
        if cleaned.hasPrefix("#") { cleaned.removeFirst() }
        var rgb: UInt64 = 0
        guard cleaned.count == 6, Scanner(string: cleaned).scanHexInt64(&rgb) else {
            return NSColor(srgbRed: 0.25, green: 0.45, blue: 0.85, alpha: alpha)
        }
        let r = CGFloat((rgb & 0xFF0000) >> 16) / 255.0
        let g = CGFloat((rgb & 0x00FF00) >> 8) / 255.0
        let b = CGFloat(rgb & 0x0000FF) / 255.0
        return NSColor(srgbRed: r, green: g, blue: b, alpha: alpha)
    }

    public static func adjust(_ color: NSColor, factor: CGFloat) -> NSColor {
        guard let rgb = color.usingColorSpace(.sRGB) else { return color }
        var r: CGFloat = 0
        var g: CGFloat = 0
        var b: CGFloat = 0
        var a: CGFloat = 1
        rgb.getRed(&r, green: &g, blue: &b, alpha: &a)
        if factor >= 0 {
            return NSColor(
                srgbRed: min(1, r + (1 - r) * factor),
                green: min(1, g + (1 - g) * factor),
                blue: min(1, b + (1 - b) * factor),
                alpha: a
            )
        } else {
            let m = max(0, 1 + factor)
            return NSColor(srgbRed: r * m, green: g * m, blue: b * m, alpha: a)
        }
    }
}

private func safeRoundedRectPath(_ rect: CGRect, radius: CGFloat) -> CGPath {
    let rx = max(0, min(radius, rect.width * 0.5))
    let ry = max(0, min(radius, rect.height * 0.5))
    return CGPath(roundedRect: rect, cornerWidth: rx, cornerHeight: ry, transform: nil)
}

// MARK: - Authentic 3D Nintendo Mii Renderer (macOS CoreGraphics + AppKit)

public enum DeskMiiRenderer {

    /// Rendert den 3D-Mii in ein scharfes NSImage (für das Wii Mii-Kanal Studio)
    public static func renderImage(
        profile: MiiProfile,
        needs: NeedsState,
        isSleeping: Bool,
        size: CGSize,
        time: Double = 0
    ) -> NSImage {
        let image = NSImage(size: size, flipped: true) { rect in
            guard let cg = NSGraphicsContext.current?.cgContext else { return false }
            var pose = MiiRenderPose()
            pose.x = rect.width * 0.5
            pose.feetY = rect.height * 0.90
            pose.scale = min(rect.width / 128.0, rect.height / 172.0)
            pose.needs = needs
            pose.isSleeping = isSleeping
            pose.time = time
            drawBuddy(in: cg, profile: profile, pose: pose)
            return true
        }
        return image
    }

    /// Zeichnet den kompletten 3D-Mii in einen Top-Left-Flipped CGContext
    public static func drawBuddy(
        in ctx: CGContext,
        profile: MiiProfile,
        pose: MiiRenderPose
    ) {
        ctx.saveGState()
        ctx.translateBy(x: pose.x, y: pose.feetY)
        ctx.scaleBy(x: pose.scale, y: pose.scale)

        let bodyW = CGFloat(max(0.82, min(1.22, profile.bodyWidth)))
        let bodyH = CGFloat(max(0.86, min(1.18, profile.bodyHeight)))

        let skinBase = MiiColor.nsColor(hex: profile.skinToneHex)
        let shirtBase = MiiColor.nsColor(hex: profile.shirtColorHex)
        let pantsBase = MiiColor.nsColor(hex: profile.pantsColorHex)
        let shoesBase = MiiColor.nsColor(hex: profile.shoesColorHex)
        let hairBase = MiiColor.nsColor(hex: profile.hairColorHex)

        let isTired = !pose.isSleeping && pose.needs.energy < 44
        let isBored = !pose.isSleeping && !pose.isWorking && pose.needs.happiness < 40
        let isHungry = !pose.isSleeping && pose.needs.hunger < 38
        let dirtLevel = max(0.0, min(1.0, (58.0 - pose.needs.hygiene) / 52.0))

        let breath = CGFloat(sin(pose.time * (pose.isSleeping ? 1.8 : 3.0))) * (pose.isSleeping ? 1.2 : 1.4)
        let bounceY: CGFloat
        if pose.isSitting {
            bounceY = 12
        } else if pose.isSleeping {
            bounceY = 16
        } else if pose.isPickedUp {
            bounceY = -4 + CGFloat(sin(pose.time * 8.0)) * 2.0
        } else {
            bounceY = -abs(CGFloat(sin(pose.walkPhase))) * 4.5 * pose.speedRatio + breath
        }

        let tiredSlouch: CGFloat = isTired ? 2.5 : 0
        let hipY: CGFloat = (-36 * bodyH) + bounceY + tiredSlouch
        let torsoHeight: CGFloat = 46 * bodyH
        let shoulderY: CGFloat = hipY - torsoHeight
        let headCenterY: CGFloat = shoulderY - 30

        // 1. Bodenschatten
        if !pose.isPickedUp && !pose.isClimbing {
            let shadowRect = CGRect(x: -26 * bodyW, y: -5, width: 52 * bodyW, height: 10)
            ctx.setFillColor(NSColor(srgbRed: 0, green: 0, blue: 0, alpha: 0.24).cgColor)
            ctx.fillEllipse(in: shadowRect)
        }

        // 2. Beine & Schuhe (inkl. Baggy Jeans, Cargo, Shorts, Flared, Faltenrock)
        let leftSwing: CGFloat
        let rightSwing: CGFloat
        if pose.isClimbing {
            leftSwing = CGFloat(sin(pose.time * 9.0)) * 9
            rightSwing = -leftSwing
        } else if pose.isSitting {
            leftSwing = 5
            rightSwing = -5
        } else if pose.isPickedUp {
            leftSwing = CGFloat(sin(pose.time * 10.0)) * 10
            rightSwing = -leftSwing
        } else {
            leftSwing = CGFloat(sin(pose.walkPhase)) * 11 * pose.speedRatio
            rightSwing = -leftSwing
        }

        let legSpread: CGFloat = 10.5 * bodyW
        drawLegAndShoe(
            in: ctx,
            hipX: -legSpread,
            hipY: hipY,
            swing: leftSwing,
            isSitting: pose.isSitting,
            pantsStyle: profile.pantsStyle,
            pantsColor: pantsBase,
            shoesStyle: profile.shoesStyle,
            shoesColor: shoesBase,
            skinColor: skinBase,
            dirtLevel: dirtLevel
        )
        drawLegAndShoe(
            in: ctx,
            hipX: legSpread,
            hipY: hipY,
            swing: rightSwing,
            isSitting: pose.isSitting,
            pantsStyle: profile.pantsStyle,
            pantsColor: pantsBase,
            shoesStyle: profile.shoesStyle,
            shoesColor: shoesBase,
            skinColor: skinBase,
            dirtLevel: dirtLevel
        )

        if profile.pantsStyle == .pleatedSkirt {
            drawPleatedSkirt(in: ctx, hipY: hipY, bodyW: bodyW, color: pantsBase)
        }

        // 3. Hinterer Arm (automatisch ans Oberteil angepasst!)
        let armSwing: CGFloat
        if pose.isWorking {
            armSwing = CGFloat(sin(pose.time * 18.0)) * 6.0
        } else if pose.isClimbing {
            armSwing = CGFloat(cos(pose.time * 9.0)) * 16.0
        } else {
            armSwing = CGFloat(sin(pose.walkPhase)) * 14.0 * pose.speedRatio
        }
        let sleeveColor: NSColor = (profile.topStyle == .varsity)
            ? MiiColor.nsColor(hex: "#F1ECE1")
            : shirtBase

        drawArm(
            in: ctx,
            shoulderX: -20 * bodyW,
            shoulderY: shoulderY + 7,
            side: -1,
            swing: -armSwing,
            isClimbing: pose.isClimbing,
            isPickedUp: pose.isPickedUp,
            isWorking: pose.isWorking,
            topStyle: profile.topStyle,
            sleeveColor: sleeveColor,
            skinColor: skinBase
        )

        // 4. Plastischer 3D-Nintendo-Mii-Torso
        draw3DTorso(
            in: ctx,
            shoulderY: shoulderY,
            hipY: hipY,
            bodyW: bodyW,
            topStyle: profile.topStyle,
            shirtColor: shirtBase,
            dirtLevel: dirtLevel
        )

        // 5. Vorderer Arm (ebenfalls automatisch ans Oberteil angepasst!)
        drawArm(
            in: ctx,
            shoulderX: 20 * bodyW,
            shoulderY: shoulderY + 7,
            side: 1,
            swing: armSwing,
            isClimbing: pose.isClimbing,
            isPickedUp: pose.isPickedUp,
            isWorking: pose.isWorking,
            topStyle: profile.topStyle,
            sleeveColor: sleeveColor,
            skinColor: skinBase
        )

        // Mini-MacBook bei aktiver Arbeits-Animation (nur während der Nutzer schreibt!)
        if pose.isWorking && !pose.isClimbing && !pose.isPickedUp && !pose.isSleeping {
            drawMiniLaptop(in: ctx, x: pose.facing * 20, y: hipY - 8, time: pose.time)
        }

        // 6. Zylindrischer 3D-Hals + Kinnschatten
        let neckRect = CGRect(x: -7, y: shoulderY - 9, width: 14, height: 13)
        ctx.setFillColor(MiiColor.adjust(skinBase, factor: -0.10).cgColor)
        ctx.fill(neckRect)
        ctx.setFillColor(NSColor(srgbRed: 0, green: 0, blue: 0, alpha: 0.14).cgColor)
        ctx.fillEllipse(in: CGRect(x: -9, y: shoulderY - 8, width: 18, height: 7))

        // 7. 3D-Mii-Kopf, Haare, Gesicht, Brille, Hut & Bedürfnis-Effekte
        drawHead(
            in: ctx,
            centerY: headCenterY,
            profile: profile,
            skinBase: skinBase,
            hairBase: hairBase,
            pose: pose,
            isTired: isTired,
            isBored: isBored,
            isHungry: isHungry,
            dirtLevel: dirtLevel
        )

        // 8. Körper-Effekte für Hunger, Langeweile, Dreck & Schlaf
        drawNeedOverlays(
            in: ctx,
            torsoMidY: (shoulderY + hipY) * 0.5,
            headTopY: headCenterY - 34,
            pose: pose,
            isHungry: isHungry,
            isBored: isBored,
            dirtLevel: dirtLevel
        )

        ctx.restoreGState()
    }

    private static func drawMiniLaptop(in ctx: CGContext, x: CGFloat, y: CGFloat, time: Double) {
        ctx.saveGState()
        // Base
        let baseRect = CGRect(x: x - 14, y: y + 6, width: 28, height: 4)
        ctx.setFillColor(NSColor(srgbRed: 0.78, green: 0.82, blue: 0.88, alpha: 1).cgColor)
        ctx.addPath(safeRoundedRectPath(baseRect, radius: 2))
        ctx.fillPath()
        // Screen
        let screenRect = CGRect(x: x - 12, y: y - 10, width: 24, height: 16)
        ctx.setFillColor(NSColor(srgbRed: 0.14, green: 0.18, blue: 0.26, alpha: 1).cgColor)
        ctx.addPath(safeRoundedRectPath(screenRect, radius: 3))
        ctx.fillPath()
        // Glowing code/text lines
        let glow: CGFloat = 0.7 + CGFloat(sin(time * 8.0)) * 0.25
        ctx.setFillColor(NSColor(srgbRed: 0.28, green: 0.78, blue: 1.0, alpha: glow).cgColor)
        ctx.fill(CGRect(x: x - 8, y: y - 6, width: 12, height: 2))
        ctx.fill(CGRect(x: x - 8, y: y - 2, width: 15, height: 2))
        ctx.fill(CGRect(x: x - 8, y: y + 2, width: 9, height: 2))
        ctx.restoreGState()
    }

    // MARK: - 3D Torso & 12 Era Top Styles

    private static func draw3DTorso(
        in ctx: CGContext,
        shoulderY: CGFloat,
        hipY: CGFloat,
        bodyW: CGFloat,
        topStyle: TopStyle,
        shirtColor: NSColor,
        dirtLevel: Double
    ) {
        let isOversized = (topStyle == .hoodie || topStyle == .oversizedTee || topStyle == .puffer)
        let topHalfW: CGFloat = (isOversized ? 23.0 : 19.5) * bodyW
        let botHalfW: CGFloat = (isOversized ? 24.5 : 21.0) * bodyW
        let torsoH = hipY - shoulderY

        let path = CGMutablePath()
        path.move(to: CGPoint(x: -topHalfW + 5, y: shoulderY))
        path.addQuadCurve(
            to: CGPoint(x: topHalfW - 5, y: shoulderY),
            control: CGPoint(x: 0, y: shoulderY - 3.5)
        )
        path.addQuadCurve(
            to: CGPoint(x: topHalfW, y: shoulderY + 10),
            control: CGPoint(x: topHalfW + 1.5, y: shoulderY + 1)
        )
        path.addCurve(
            to: CGPoint(x: botHalfW - 2, y: hipY + 3),
            control1: CGPoint(x: topHalfW + 2.5, y: shoulderY + torsoH * 0.55),
            control2: CGPoint(x: botHalfW + 2, y: hipY - 6)
        )
        path.addQuadCurve(
            to: CGPoint(x: -botHalfW + 2, y: hipY + 3),
            control: CGPoint(x: 0, y: hipY + 7.5)
        )
        path.addCurve(
            to: CGPoint(x: -topHalfW, y: shoulderY + 10),
            control1: CGPoint(x: -botHalfW - 2, y: hipY - 6),
            control2: CGPoint(x: -topHalfW - 2.5, y: shoulderY + torsoH * 0.55)
        )
        path.addQuadCurve(
            to: CGPoint(x: -topHalfW + 5, y: shoulderY),
            control: CGPoint(x: -topHalfW - 1.5, y: shoulderY + 1)
        )
        path.closeSubpath()

        ctx.saveGState()
        ctx.addPath(path)
        ctx.clip()

        let colors = [
            MiiColor.adjust(shirtColor, factor: 0.28).cgColor,
            shirtColor.cgColor,
            MiiColor.adjust(shirtColor, factor: -0.28).cgColor
        ] as CFArray
        let space = CGColorSpaceCreateDeviceRGB()
        if let grad = CGGradient(colorsSpace: space, colors: colors, locations: [0.0, 0.55, 1.0]) {
            ctx.drawRadialGradient(
                grad,
                startCenter: CGPoint(x: -topHalfW * 0.32, y: shoulderY + torsoH * 0.25),
                startRadius: 2,
                endCenter: CGPoint(x: 4, y: shoulderY + torsoH * 0.65),
                endRadius: max(topHalfW, torsoH) * 1.15,
                options: [.drawsBeforeStartLocation, .drawsAfterEndLocation]
            )
        }

        // Glanzlicht auf der Brust
        ctx.setFillColor(NSColor(srgbRed: 1, green: 1, blue: 1, alpha: 0.15).cgColor)
        ctx.fillEllipse(in: CGRect(x: -topHalfW * 0.55, y: shoulderY + 5, width: topHalfW * 0.85, height: 14))

        switch topStyle {
        case .hoodie:
            ctx.setStrokeColor(MiiColor.adjust(shirtColor, factor: -0.35).cgColor)
            ctx.setLineWidth(2.4)
            ctx.addArc(center: CGPoint(x: 0, y: shoulderY + 2), radius: 11, startAngle: 0.15, endAngle: CGFloat.pi - 0.15, clockwise: false)
            ctx.strokePath()
            ctx.setStrokeColor(NSColor(srgbRed: 1, green: 1, blue: 1, alpha: 0.85).cgColor)
            ctx.setLineWidth(1.5)
            ctx.move(to: CGPoint(x: -4, y: shoulderY + 8))
            ctx.addLine(to: CGPoint(x: -4.5, y: shoulderY + 21))
            ctx.move(to: CGPoint(x: 4, y: shoulderY + 8))
            ctx.addLine(to: CGPoint(x: 4.5, y: shoulderY + 21))
            ctx.strokePath()
            ctx.setFillColor(MiiColor.adjust(shirtColor, factor: -0.15).cgColor)
            let pocket = CGRect(x: -13 * bodyW, y: hipY - 14, width: 26 * bodyW, height: 13)
            ctx.addPath(safeRoundedRectPath(pocket, radius: 5))
            ctx.fillPath()

        case .puffer:
            ctx.setStrokeColor(MiiColor.adjust(shirtColor, factor: -0.32).cgColor)
            ctx.setLineWidth(1.5)
            for row in 1...3 {
                let y = shoulderY + CGFloat(row) * (torsoH / 4.0)
                ctx.move(to: CGPoint(x: -botHalfW, y: y))
                ctx.addLine(to: CGPoint(x: botHalfW, y: y))
            }
            ctx.strokePath()
            ctx.setStrokeColor(NSColor(srgbRed: 0, green: 0, blue: 0, alpha: 0.35).cgColor)
            ctx.setLineWidth(2)
            ctx.move(to: CGPoint(x: 0, y: shoulderY))
            ctx.addLine(to: CGPoint(x: 0, y: hipY + 4))
            ctx.strokePath()

        case .flannel:
            ctx.setStrokeColor(NSColor(srgbRed: 0, green: 0, blue: 0, alpha: 0.24).cgColor)
            ctx.setLineWidth(3.2)
            for x in stride(from: CGFloat(-18), through: CGFloat(18), by: CGFloat(10)) {
                ctx.move(to: CGPoint(x: x, y: shoulderY))
                ctx.addLine(to: CGPoint(x: x, y: hipY + 6))
            }
            for y in stride(from: shoulderY + 8, through: hipY, by: CGFloat(10)) {
                ctx.move(to: CGPoint(x: -botHalfW, y: y))
                ctx.addLine(to: CGPoint(x: botHalfW, y: y))
            }
            ctx.strokePath()

        case .varsity:
            ctx.setStrokeColor(NSColor(srgbRed: 1, green: 1, blue: 1, alpha: 0.85).cgColor)
            ctx.setLineWidth(2.2)
            ctx.move(to: CGPoint(x: 0, y: shoulderY + 2))
            ctx.addLine(to: CGPoint(x: 0, y: hipY + 4))
            ctx.strokePath()
            ctx.setFillColor(NSColor(srgbRed: 1, green: 1, blue: 1, alpha: 0.85).cgColor)
            ctx.fill(CGRect(x: -botHalfW, y: hipY - 3, width: botHalfW * 2, height: 3))
            ctx.fillEllipse(in: CGRect(x: 6, y: shoulderY + 12, width: 7, height: 7))

        case .trackJacket:
            ctx.setFillColor(NSColor(srgbRed: 1, green: 1, blue: 1, alpha: 0.85).cgColor)
            ctx.fill(CGRect(x: -topHalfW + 2, y: shoulderY, width: 3.5, height: torsoH + 4))
            ctx.fill(CGRect(x: topHalfW - 5.5, y: shoulderY, width: 3.5, height: torsoH + 4))
            ctx.setStrokeColor(NSColor(srgbRed: 1, green: 1, blue: 1, alpha: 0.7).cgColor)
            ctx.setLineWidth(1.6)
            ctx.move(to: CGPoint(x: 0, y: shoulderY))
            ctx.addLine(to: CGPoint(x: 0, y: hipY + 4))
            ctx.strokePath()

        case .denimJacket:
            ctx.setStrokeColor(MiiColor.nsColor(hex: "#EAB308", alpha: 0.7).cgColor)
            ctx.setLineWidth(1.2)
            ctx.stroke(CGRect(x: -14, y: shoulderY + 11, width: 10, height: 9))
            ctx.stroke(CGRect(x: 4, y: shoulderY + 11, width: 10, height: 9))
            ctx.move(to: CGPoint(x: 0, y: shoulderY + 2))
            ctx.addLine(to: CGPoint(x: 0, y: hipY + 4))
            ctx.strokePath()

        case .suit:
            let vPath = CGMutablePath()
            vPath.move(to: CGPoint(x: -7, y: shoulderY))
            vPath.addLine(to: CGPoint(x: 7, y: shoulderY))
            vPath.addLine(to: CGPoint(x: 0, y: shoulderY + 20))
            vPath.closeSubpath()
            ctx.setFillColor(NSColor(srgbRed: 1, green: 1, blue: 1, alpha: 1).cgColor)
            ctx.addPath(vPath)
            ctx.fillPath()

            let tie = CGMutablePath()
            tie.move(to: CGPoint(x: -2.5, y: shoulderY + 3))
            tie.addLine(to: CGPoint(x: 2.5, y: shoulderY + 3))
            tie.addLine(to: CGPoint(x: 3.2, y: shoulderY + 21))
            tie.addLine(to: CGPoint(x: 0, y: shoulderY + 26))
            tie.addLine(to: CGPoint(x: -3.2, y: shoulderY + 21))
            tie.closeSubpath()
            ctx.setFillColor(MiiColor.nsColor(hex: "#DC2626").cgColor)
            ctx.addPath(tie)
            ctx.fillPath()

        case .jersey:
            ctx.setFillColor(NSColor(srgbRed: 1, green: 1, blue: 1, alpha: 0.9).cgColor)
            ctx.fill(CGRect(x: -botHalfW, y: shoulderY + 15, width: botHalfW * 2, height: 5))
            ctx.fillEllipse(in: CGRect(x: -5, y: shoulderY + 23, width: 10, height: 10))

        case .polo:
            ctx.setFillColor(MiiColor.adjust(shirtColor, factor: 0.22).cgColor)
            ctx.fill(CGRect(x: -8, y: shoulderY, width: 16, height: 5))
            ctx.setFillColor(NSColor(srgbRed: 1, green: 1, blue: 1, alpha: 0.9).cgColor)
            ctx.fillEllipse(in: CGRect(x: -1.5, y: shoulderY + 7, width: 3, height: 3))
            ctx.fillEllipse(in: CGRect(x: -1.5, y: shoulderY + 12, width: 3, height: 3))

        case .turtleneck:
            ctx.setFillColor(MiiColor.adjust(shirtColor, factor: -0.14).cgColor)
            ctx.fill(CGRect(x: -9, y: shoulderY - 5, width: 18, height: 9))

        case .oversizedTee, .classicMii:
            ctx.setStrokeColor(MiiColor.adjust(shirtColor, factor: -0.25).cgColor)
            ctx.setLineWidth(2.0)
            ctx.addArc(center: CGPoint(x: 0, y: shoulderY + 1), radius: 8.5, startAngle: 0.1, endAngle: CGFloat.pi - 0.1, clockwise: false)
            ctx.strokePath()
        }

        if dirtLevel > 0.15 {
            let alpha = CGFloat(dirtLevel * 0.58)
            ctx.setFillColor(NSColor(srgbRed: 0.42, green: 0.30, blue: 0.18, alpha: alpha).cgColor)
            ctx.fillEllipse(in: CGRect(x: -12, y: shoulderY + 22, width: 11, height: 7))
            ctx.fillEllipse(in: CGRect(x: 5, y: shoulderY + 14, width: 8, height: 6))
            if dirtLevel > 0.55 {
                ctx.fillEllipse(in: CGRect(x: -4, y: hipY - 12, width: 13, height: 8))
            }
        }

        ctx.restoreGState()

        ctx.setStrokeColor(MiiColor.adjust(shirtColor, factor: -0.40).cgColor)
        ctx.setLineWidth(1.5)
        ctx.addPath(path)
        ctx.strokePath()
    }

    // MARK: - 3D Arms (Auto-Matching Sleeve Color & Length!)

    private static func drawArm(
        in ctx: CGContext,
        shoulderX: CGFloat,
        shoulderY: CGFloat,
        side: CGFloat,
        swing: CGFloat,
        isClimbing: Bool,
        isPickedUp: Bool,
        isWorking: Bool,
        topStyle: TopStyle,
        sleeveColor: NSColor,
        skinColor: NSColor
    ) {
        let endX: CGFloat
        let endY: CGFloat
        if isPickedUp {
            endX = shoulderX + side * 16
            endY = shoulderY - 16
        } else if isClimbing {
            endX = shoulderX + side * 8
            endY = shoulderY - 18 + swing * 0.7
        } else if isWorking {
            endX = shoulderX * 0.45 + side * 6
            endY = shoulderY + 22 + swing * 0.55
        } else {
            endX = shoulderX + side * 7 + swing * 0.45
            endY = shoulderY + 28 - abs(swing) * 0.25
        }

        let midX = (shoulderX + endX) * 0.52
        let midY = (shoulderY + endY) * 0.52

        ctx.saveGState()
        ctx.setLineCap(.round)

        if topStyle.isShortSleeve {
            ctx.setStrokeColor(skinColor.cgColor)
            ctx.setLineWidth(8.5)
            ctx.move(to: CGPoint(x: midX, y: midY))
            ctx.addLine(to: CGPoint(x: endX, y: endY))
            ctx.strokePath()

            ctx.setStrokeColor(sleeveColor.cgColor)
            ctx.setLineWidth(11.0)
            ctx.move(to: CGPoint(x: shoulderX, y: shoulderY))
            ctx.addLine(to: CGPoint(x: midX, y: midY))
            ctx.strokePath()
        } else {
            ctx.setStrokeColor(MiiColor.adjust(sleeveColor, factor: -0.32).cgColor)
            ctx.setLineWidth(12.2)
            ctx.move(to: CGPoint(x: shoulderX, y: shoulderY))
            ctx.addLine(to: CGPoint(x: endX, y: endY))
            ctx.strokePath()

            ctx.setStrokeColor(sleeveColor.cgColor)
            ctx.setLineWidth(9.8)
            ctx.move(to: CGPoint(x: shoulderX, y: shoulderY))
            ctx.addLine(to: CGPoint(x: endX, y: endY))
            ctx.strokePath()

            if topStyle == .trackJacket {
                ctx.setStrokeColor(NSColor(srgbRed: 1, green: 1, blue: 1, alpha: 0.8).cgColor)
                ctx.setLineWidth(1.8)
                ctx.move(to: CGPoint(x: shoulderX + side * 2, y: shoulderY))
                ctx.addLine(to: CGPoint(x: endX + side * 2, y: endY))
                ctx.strokePath()
            }
        }

        // Glänzende Nintendo-Mii-Kugelhand
        let handRect = CGRect(x: endX - 6, y: endY - 6, width: 12, height: 12)
        ctx.setFillColor(skinColor.cgColor)
        ctx.fillEllipse(in: handRect)
        ctx.setFillColor(NSColor(srgbRed: 1, green: 1, blue: 1, alpha: 0.28).cgColor)
        ctx.fillEllipse(in: CGRect(x: endX - 3.5, y: endY - 4, width: 4.5, height: 3.5))
        ctx.setStrokeColor(MiiColor.adjust(skinColor, factor: -0.30).cgColor)
        ctx.setLineWidth(1.1)
        ctx.strokeEllipse(in: handRect)

        ctx.restoreGState()
    }

    // MARK: - 3D Legs & Shoes

    private static func drawLegAndShoe(
        in ctx: CGContext,
        hipX: CGFloat,
        hipY: CGFloat,
        swing: CGFloat,
        isSitting: Bool,
        pantsStyle: PantsStyle,
        pantsColor: NSColor,
        shoesStyle: ShoesStyle,
        shoesColor: NSColor,
        skinColor: NSColor,
        dirtLevel: Double
    ) {
        let footX = hipX + (isSitting ? (hipX > 0 ? 7 : -7) : swing)
        let footY: CGFloat = isSitting ? (hipY + 24) : -5

        ctx.saveGState()

        if pantsStyle == .shorts || pantsStyle == .pleatedSkirt {
            ctx.setLineCap(.round)
            ctx.setStrokeColor(skinColor.cgColor)
            ctx.setLineWidth(10.5)
            ctx.move(to: CGPoint(x: hipX, y: hipY))
            ctx.addLine(to: CGPoint(x: footX, y: footY))
            ctx.strokePath()

            if pantsStyle == .shorts {
                let midX = hipX + (footX - hipX) * 0.48
                let midY = hipY + (footY - hipY) * 0.48
                ctx.setStrokeColor(pantsColor.cgColor)
                ctx.setLineWidth(14.5)
                ctx.move(to: CGPoint(x: hipX, y: hipY))
                ctx.addLine(to: CGPoint(x: midX, y: midY))
                ctx.strokePath()
            }

            let sockStartY = footY - 8
            ctx.setStrokeColor(NSColor(srgbRed: 1, green: 1, blue: 1, alpha: 1).cgColor)
            ctx.setLineWidth(10.8)
            ctx.move(to: CGPoint(x: footX, y: sockStartY))
            ctx.addLine(to: CGPoint(x: footX, y: footY))
            ctx.strokePath()
        } else {
            let topW: CGFloat
            let botW: CGFloat
            switch pantsStyle {
            case .baggyJeans:
                topW = 9.0
                botW = 12.2
            case .flared:
                topW = 6.8
                botW = 13.0
            case .cargo:
                topW = 8.4
                botW = 10.2
            case .joggers:
                topW = 8.2
                botW = 6.2
            default:
                topW = 7.4
                botW = 7.8
            }

            let baggyExtra: CGFloat = pantsStyle == .baggyJeans ? 3 : 0
            let legPath = CGMutablePath()
            legPath.move(to: CGPoint(x: hipX - topW, y: hipY))
            legPath.addLine(to: CGPoint(x: hipX + topW, y: hipY))
            legPath.addLine(to: CGPoint(x: footX + botW, y: footY + baggyExtra))
            legPath.addLine(to: CGPoint(x: footX - botW, y: footY + baggyExtra))
            legPath.closeSubpath()

            ctx.setFillColor(pantsColor.cgColor)
            ctx.addPath(legPath)
            ctx.fillPath()

            ctx.setStrokeColor(MiiColor.adjust(pantsColor, factor: 0.22).cgColor)
            ctx.setLineWidth(2.0)
            ctx.move(to: CGPoint(x: hipX - topW * 0.25, y: hipY + 3))
            ctx.addLine(to: CGPoint(x: footX - botW * 0.25, y: footY - 3))
            ctx.strokePath()

            if pantsStyle == .baggyJeans {
                ctx.setStrokeColor(MiiColor.adjust(pantsColor, factor: -0.28).cgColor)
                ctx.setLineWidth(1.5)
                ctx.move(to: CGPoint(x: footX - botW + 1, y: footY - 2))
                ctx.addLine(to: CGPoint(x: footX + botW - 1, y: footY - 2))
                ctx.strokePath()
            } else if pantsStyle == .cargo {
                let sideDir: CGFloat = hipX < 0 ? -1 : 1
                let pocketX = (hipX + footX) * 0.5 + sideDir * 6
                let pocketY = (hipY + footY) * 0.5 - 3
                ctx.setFillColor(MiiColor.adjust(pantsColor, factor: -0.14).cgColor)
                ctx.fill(CGRect(x: pocketX - 3.5, y: pocketY, width: 7, height: 8))
            } else if pantsStyle == .joggers {
                ctx.setFillColor(MiiColor.adjust(pantsColor, factor: -0.22).cgColor)
                ctx.fill(CGRect(x: footX - botW, y: footY - 4, width: botW * 2, height: 4))
            }

            if dirtLevel > 0.28 {
                ctx.setFillColor(NSColor(srgbRed: 0.42, green: 0.30, blue: 0.18, alpha: CGFloat(dirtLevel * 0.55)).cgColor)
                ctx.fillEllipse(in: CGRect(x: footX - 5, y: footY - 12, width: 9, height: 6))
            }

            ctx.setStrokeColor(MiiColor.adjust(pantsColor, factor: -0.38).cgColor)
            ctx.setLineWidth(1.3)
            ctx.addPath(legPath)
            ctx.strokePath()
        }

        let shoeW: CGFloat = (shoesStyle == .chunky || shoesStyle == .boots) ? 21 : 18
        let shoeH: CGFloat = (shoesStyle == .chunky) ? 10 : (shoesStyle == .boots ? 11 : 8.5)
        let shoeRect = CGRect(x: footX - shoeW * 0.46, y: footY - 1, width: shoeW, height: shoeH)
        let shoePath = safeRoundedRectPath(shoeRect, radius: shoeH * 0.48)
        ctx.setFillColor(shoesColor.cgColor)
        ctx.addPath(shoePath)
        ctx.fillPath()

        if shoesStyle == .chunky || shoesStyle == .sneaker || shoesStyle == .hightops || shoesStyle == .sport {
            ctx.setFillColor(NSColor(srgbRed: 1, green: 1, blue: 1, alpha: 0.92).cgColor)
            ctx.fill(CGRect(x: shoeRect.minX + 1, y: shoeRect.maxY - 3, width: shoeRect.width - 2, height: 3))
        }
        ctx.setStrokeColor(MiiColor.adjust(shoesColor, factor: -0.40).cgColor)
        ctx.setLineWidth(1.2)
        ctx.addPath(shoePath)
        ctx.strokePath()

        ctx.restoreGState()
    }

    private static func drawPleatedSkirt(in ctx: CGContext, hipY: CGFloat, bodyW: CGFloat, color: NSColor) {
        let wTop = 20 * bodyW
        let wBot = 28 * bodyW
        let path = CGMutablePath()
        path.move(to: CGPoint(x: -wTop, y: hipY - 2))
        path.addLine(to: CGPoint(x: wTop, y: hipY - 2))
        path.addLine(to: CGPoint(x: wBot, y: hipY + 19))
        path.addQuadCurve(to: CGPoint(x: -wBot, y: hipY + 19), control: CGPoint(x: 0, y: hipY + 23))
        path.closeSubpath()

        ctx.setFillColor(color.cgColor)
        ctx.addPath(path)
        ctx.fillPath()
        ctx.setStrokeColor(MiiColor.adjust(color, factor: -0.30).cgColor)
        ctx.setLineWidth(1.3)
        for i in -2...2 {
            let fx = CGFloat(i) * 8.5
            ctx.move(to: CGPoint(x: fx * 0.75, y: hipY - 1))
            ctx.addLine(to: CGPoint(x: fx, y: hipY + 20))
        }
        ctx.strokePath()
    }

    // MARK: - 3D Nintendo Mii Head, Hair, Face & Need Expressions

    private static func drawHead(
        in ctx: CGContext,
        centerY: CGFloat,
        profile: MiiProfile,
        skinBase: NSColor,
        hairBase: NSColor,
        pose: MiiRenderPose,
        isTired: Bool,
        isBored: Bool,
        isHungry: Bool,
        dirtLevel: Double
    ) {
        let face = profile.face
        var rx: CGFloat = 29.0
        var ry: CGFloat = 31.5
        switch face.headShape {
        case .round: rx = 31; ry = 30.5
        case .square: rx = 30; ry = 31
        case .long: rx = 26; ry = 34
        case .chubby: rx = 32.5; ry = 31
        case .slimV: rx = 27.5; ry = 32
        case .heart: rx = 29.5; ry = 31.5
        case .diamond: rx = 28.5; ry = 32.5
        case .oval: rx = 29; ry = 31.5
        }

        if profile.hairStyle == .longStraight || profile.hairStyle == .bob || profile.hairStyle == .wolfCut || profile.hairStyle == .ponytail {
            ctx.setFillColor(MiiColor.adjust(hairBase, factor: -0.15).cgColor)
            let backH: CGFloat = (profile.hairStyle == .longStraight) ? 58 : 38
            let backRect = CGRect(x: -rx - 5, y: centerY - ry + 6, width: (rx + 5) * 2, height: backH)
            ctx.addPath(safeRoundedRectPath(backRect, radius: 16))
            ctx.fillPath()
        }

        ctx.setFillColor(MiiColor.adjust(skinBase, factor: -0.06).cgColor)
        ctx.fillEllipse(in: CGRect(x: -rx - 5.5, y: centerY - 5, width: 10, height: 14))
        ctx.fillEllipse(in: CGRect(x: rx - 4.5, y: centerY - 5, width: 10, height: 14))

        let headRect = CGRect(x: -rx, y: centerY - ry, width: rx * 2, height: ry * 2)
        let cornerR: CGFloat = (face.headShape == .square) ? 18 : rx
        let headPath = safeRoundedRectPath(headRect, radius: cornerR)

        ctx.saveGState()
        ctx.addPath(headPath)
        ctx.clip()

        let headColors = [
            MiiColor.adjust(skinBase, factor: 0.22).cgColor,
            skinBase.cgColor,
            MiiColor.adjust(skinBase, factor: -0.18).cgColor
        ] as CFArray
        if let grad = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: headColors, locations: [0, 0.62, 1]) {
            ctx.drawRadialGradient(
                grad,
                startCenter: CGPoint(x: -8, y: centerY - 12),
                startRadius: 3,
                endCenter: CGPoint(x: 3, y: centerY + 6),
                endRadius: max(rx, ry) * 1.15,
                options: [.drawsBeforeStartLocation, .drawsAfterEndLocation]
            )
        }

        if face.blushEnabled && !isTired {
            ctx.setFillColor(NSColor(srgbRed: 0.96, green: 0.48, blue: 0.52, alpha: 0.24).cgColor)
            ctx.fillEllipse(in: CGRect(x: -20, y: centerY + 3, width: 11, height: 6))
            ctx.fillEllipse(in: CGRect(x: 9, y: centerY + 3, width: 11, height: 6))
        }

        if face.frecklesEnabled {
            ctx.setFillColor(NSColor(srgbRed: 0.55, green: 0.32, blue: 0.20, alpha: 0.45).cgColor)
            let freckleXs: [CGFloat] = [-15, -12, -14, 11, 14, 12.5]
            for dx in freckleXs {
                let dy: CGFloat = abs(dx).truncatingRemainder(dividingBy: 3)
                ctx.fillEllipse(in: CGRect(x: dx, y: centerY + 4 + dy, width: 1.8, height: 1.8))
            }
        }
        if face.moleEnabled {
            ctx.setFillColor(NSColor(srgbRed: 0.24, green: 0.16, blue: 0.12, alpha: 0.85).cgColor)
            ctx.fillEllipse(in: CGRect(x: 11, y: centerY + 11, width: 2.6, height: 2.6))
        }

        if dirtLevel > 0.12 {
            let alpha = CGFloat(dirtLevel * 0.55)
            ctx.setFillColor(NSColor(srgbRed: 0.45, green: 0.31, blue: 0.18, alpha: alpha).cgColor)
            ctx.fillEllipse(in: CGRect(x: -20, y: centerY + 6, width: 10, height: 5.5))
            ctx.fillEllipse(in: CGRect(x: 8, y: centerY - 14, width: 11, height: 5))
            if dirtLevel > 0.5 {
                ctx.fillEllipse(in: CGRect(x: 11, y: centerY + 8, width: 8, height: 5))
            }
        }

        ctx.restoreGState()

        ctx.setStrokeColor(MiiColor.adjust(skinBase, factor: -0.32).cgColor)
        ctx.setLineWidth(1.4)
        ctx.addPath(headPath)
        ctx.strokePath()

        let eyeSpacing: CGFloat = 10.5 + CGFloat(face.eyeSpacing) * 3.0
        let eyeY: CGFloat = centerY - 2.0 + CGFloat(face.eyeY) * 4.0
        let eyeScale = CGFloat(max(0.75, min(1.3, face.eyeSize)))
        let eyeColor = MiiColor.nsColor(hex: face.eyeColorHex)

        // AUGENRINGE bei Müdigkeit
        if isTired {
            let tiredStrength = CGFloat(min(1.0, (46.0 - pose.needs.energy) / 36.0))
            ctx.setStrokeColor(NSColor(srgbRed: 0.32, green: 0.22, blue: 0.44, alpha: 0.34 + tiredStrength * 0.36).cgColor)
            ctx.setLineWidth(2.4 + tiredStrength * 1.4)
            ctx.setLineCap(.round)
            for side in [CGFloat(-1), CGFloat(1)] {
                let ex = side * eyeSpacing
                ctx.addArc(center: CGPoint(x: ex, y: eyeY + 2.5), radius: 6.2 * eyeScale, startAngle: 0.2, endAngle: CGFloat.pi - 0.2, clockwise: false)
                ctx.strokePath()
            }
        }

        for side in [CGFloat(-1), CGFloat(1)] {
            let ex = side * eyeSpacing
            drawEye(
                in: ctx,
                x: ex,
                y: eyeY,
                scale: eyeScale,
                style: face.eyeStyle,
                color: eyeColor,
                skinBase: skinBase,
                isClosed: pose.isSleeping || pose.isBlinking,
                isTired: isTired,
                isBored: isBored
            )
        }

        if face.eyebrowStyle != .none {
            drawEyebrows(
                in: ctx,
                eyeSpacing: eyeSpacing,
                browY: eyeY - 9.5,
                style: face.eyebrowStyle,
                color: hairBase,
                isTired: isTired
            )
        }

        drawNose(in: ctx, x: 0, y: centerY + 6.5, style: face.noseStyle, skinBase: skinBase)
        drawBeard(in: ctx, centerY: centerY, style: face.beardStyle, color: hairBase)
        drawMouth(
            in: ctx,
            x: 0,
            y: centerY + 16.5,
            style: face.mouthStyle,
            isSleeping: pose.isSleeping,
            isHungry: isHungry,
            isBored: isBored,
            isTired: isTired
        )

        drawHairFront(in: ctx, centerY: centerY, rx: rx, ry: ry, style: profile.hairStyle, color: hairBase)

        if profile.glasses != .none {
            drawGlasses(in: ctx, eyeSpacing: eyeSpacing, eyeY: eyeY, style: profile.glasses, color: MiiColor.nsColor(hex: profile.glassesColorHex))
        }
        if profile.hat != .none {
            drawHat(in: ctx, centerY: centerY, rx: rx, ry: ry, style: profile.hat, color: MiiColor.nsColor(hex: profile.hatColorHex))
        }
    }

    private static func drawEye(
        in ctx: CGContext,
        x: CGFloat,
        y: CGFloat,
        scale: CGFloat,
        style: EyeStyle,
        color: NSColor,
        skinBase: NSColor,
        isClosed: Bool,
        isTired: Bool,
        isBored: Bool
    ) {
        ctx.saveGState()
        ctx.setLineCap(.round)

        if isClosed || style == .happyArc {
            ctx.setStrokeColor(NSColor(srgbRed: 0.12, green: 0.12, blue: 0.15, alpha: 1).cgColor)
            ctx.setLineWidth(2.2)
            if style == .happyArc && !isClosed {
                ctx.addArc(center: CGPoint(x: x, y: y + 2), radius: 5.5 * scale, startAngle: CGFloat.pi + 0.25, endAngle: -0.25, clockwise: false)
            } else {
                ctx.addArc(center: CGPoint(x: x, y: y - 1), radius: 5.2 * scale, startAngle: 0.2, endAngle: CGFloat.pi - 0.2, clockwise: false)
            }
            ctx.strokePath()
            ctx.restoreGState()
            return
        }

        let w: CGFloat = (style == .roundBig ? 9.2 : (style == .dotMinimal ? 5.5 : 8.2)) * scale
        let h: CGFloat = (style == .roundBig ? 10.5 : (style == .sleepy || style == .coolHalf ? 6.2 : 8.8)) * scale

        if style != .dotMinimal {
            ctx.setFillColor(NSColor(srgbRed: 1, green: 1, blue: 1, alpha: 1).cgColor)
            ctx.fillEllipse(in: CGRect(x: x - w * 0.5, y: y - h * 0.5, width: w, height: h))
        }

        let pSize = min(w, h) * (style == .dotMinimal ? 0.95 : 0.66)
        ctx.setFillColor(color.cgColor)
        ctx.fillEllipse(in: CGRect(x: x - pSize * 0.5, y: y - pSize * 0.5, width: pSize, height: pSize))

        ctx.setFillColor(NSColor(srgbRed: 1, green: 1, blue: 1, alpha: 1).cgColor)
        let hl = max(1.6, pSize * 0.34)
        ctx.fillEllipse(in: CGRect(x: x - pSize * 0.28, y: y - pSize * 0.32, width: hl, height: hl))
        if style == .sparkle {
            ctx.fillEllipse(in: CGRect(x: x + pSize * 0.12, y: y + pSize * 0.12, width: hl * 0.6, height: hl * 0.6))
        }

        if isTired || isBored || style == .sleepy || style == .coolHalf {
            let lidRatio: CGFloat = isTired ? 0.48 : 0.38
            ctx.setFillColor(skinBase.cgColor)
            ctx.fill(CGRect(x: x - w * 0.6, y: y - h * 0.65, width: w * 1.2, height: h * lidRatio + 1.5))
            ctx.setStrokeColor(NSColor(srgbRed: 0.12, green: 0.12, blue: 0.16, alpha: 0.9).cgColor)
            ctx.setLineWidth(1.8)
            ctx.move(to: CGPoint(x: x - w * 0.55, y: y - h * (0.5 - lidRatio)))
            ctx.addLine(to: CGPoint(x: x + w * 0.55, y: y - h * (0.5 - lidRatio)))
            ctx.strokePath()
        } else if style != .dotMinimal {
            ctx.setStrokeColor(NSColor(srgbRed: 0.10, green: 0.10, blue: 0.14, alpha: 1).cgColor)
            ctx.setLineWidth(style == .catEye ? 2.4 : 1.7)
            ctx.addArc(center: CGPoint(x: x, y: y), radius: w * 0.52, startAngle: CGFloat.pi + 0.15, endAngle: -0.15, clockwise: false)
            ctx.strokePath()
        }

        ctx.restoreGState()
    }

    private static func drawEyebrows(in ctx: CGContext, eyeSpacing: CGFloat, browY: CGFloat, style: EyebrowStyle, color: NSColor, isTired: Bool) {
        ctx.saveGState()
        ctx.setStrokeColor(MiiColor.adjust(color, factor: -0.1).cgColor)
        ctx.setLineCap(.round)
        ctx.setLineWidth((style == .thick || style == .bushy) ? 3.5 : (style == .thin ? 1.5 : 2.5))

        for s in [CGFloat(-1), CGFloat(1)] {
            let cx = s * eyeSpacing
            let tilt: CGFloat
            if isTired || style == .worried {
                tilt = -2.2
            } else if style == .angled {
                tilt = 2.6
            } else {
                tilt = 0
            }
            ctx.move(to: CGPoint(x: cx - s * 5.2, y: browY + tilt))
            ctx.addQuadCurve(
                to: CGPoint(x: cx + s * 5.2, y: browY - tilt * 0.5),
                control: CGPoint(x: cx, y: browY - (style == .arched || style == .curved ? 2.6 : 0.4))
            )
            ctx.strokePath()
        }
        ctx.restoreGState()
    }

    private static func drawNose(in ctx: CGContext, x: CGFloat, y: CGFloat, style: NoseStyle, skinBase: NSColor) {
        ctx.saveGState()
        ctx.setStrokeColor(MiiColor.adjust(skinBase, factor: -0.45).cgColor)
        ctx.setLineWidth(1.6)
        ctx.setLineCap(.round)
        ctx.setLineJoin(.round)

        switch style {
        case .triangle:
            ctx.move(to: CGPoint(x: x - 1.5, y: y - 4.5))
            ctx.addLine(to: CGPoint(x: x - 4, y: y + 2))
            ctx.addLine(to: CGPoint(x: x + 3.5, y: y + 2))
            ctx.strokePath()
        case .button, .rounded:
            ctx.addArc(center: CGPoint(x: x, y: y), radius: style == .rounded ? 3.6 : 2.5, startAngle: 0.2, endAngle: CGFloat.pi - 0.2, clockwise: false)
            ctx.strokePath()
        case .long, .pointed:
            ctx.move(to: CGPoint(x: x, y: y - 6))
            ctx.addLine(to: CGPoint(x: x + (style == .pointed ? 3.5 : 1.5), y: y + 2.5))
            ctx.addLine(to: CGPoint(x: x - 2.5, y: y + 2.5))
            ctx.strokePath()
        case .flat:
            ctx.move(to: CGPoint(x: x - 3.5, y: y + 1.5))
            ctx.addLine(to: CGPoint(x: x + 3.5, y: y + 1.5))
            ctx.strokePath()
        case .dot:
            ctx.setFillColor(MiiColor.adjust(skinBase, factor: -0.42).cgColor)
            ctx.fillEllipse(in: CGRect(x: x - 1.8, y: y - 1.2, width: 3.6, height: 2.8))
        }
        ctx.restoreGState()
    }

    private static func drawBeard(in ctx: CGContext, centerY: CGFloat, style: BeardStyle, color: NSColor) {
        guard style != .none else { return }
        ctx.saveGState()
        let c = MiiColor.adjust(color, factor: -0.05)
        switch style {
        case .stubble:
            ctx.setFillColor(c.withAlphaComponent(0.22).cgColor)
            ctx.fillEllipse(in: CGRect(x: -17, y: centerY + 11, width: 34, height: 19))
        case .goatee:
            ctx.setFillColor(c.cgColor)
            ctx.fillEllipse(in: CGRect(x: -8, y: centerY + 21, width: 16, height: 9))
        case .fullBeard:
            ctx.setFillColor(c.cgColor)
            ctx.fillEllipse(in: CGRect(x: -20, y: centerY + 14, width: 40, height: 19))
        case .mustache:
            ctx.setStrokeColor(c.cgColor)
            ctx.setLineWidth(3.2)
            ctx.setLineCap(.round)
            ctx.move(to: CGPoint(x: -9, y: centerY + 12.5))
            ctx.addQuadCurve(to: CGPoint(x: 0, y: centerY + 11), control: CGPoint(x: -4, y: centerY + 9.5))
            ctx.addQuadCurve(to: CGPoint(x: 9, y: centerY + 12.5), control: CGPoint(x: 4, y: centerY + 9.5))
            ctx.strokePath()
        case .none:
            break
        }
        ctx.restoreGState()
    }

    private static func drawMouth(
        in ctx: CGContext,
        x: CGFloat,
        y: CGFloat,
        style: MouthStyle,
        isSleeping: Bool,
        isHungry: Bool,
        isBored: Bool,
        isTired: Bool
    ) {
        ctx.saveGState()
        ctx.setStrokeColor(NSColor(srgbRed: 0.28, green: 0.14, blue: 0.14, alpha: 0.95).cgColor)
        ctx.setLineWidth(2.0)
        ctx.setLineCap(.round)

        if isSleeping {
            ctx.setFillColor(NSColor(srgbRed: 0.28, green: 0.14, blue: 0.14, alpha: 0.85).cgColor)
            ctx.fillEllipse(in: CGRect(x: x - 3, y: y - 2, width: 6, height: 5))
        } else if isHungry || isBored || isTired {
            ctx.move(to: CGPoint(x: x - 6.5, y: y + 1.5))
            ctx.addQuadCurve(to: CGPoint(x: x + 6.5, y: y + 1.5), control: CGPoint(x: x, y: y - 2.2))
            ctx.strokePath()

            if isHungry {
                ctx.setFillColor(NSColor(srgbRed: 0.65, green: 0.88, blue: 1.0, alpha: 0.88).cgColor)
                ctx.fillEllipse(in: CGRect(x: x + 5.5, y: y + 1.5, width: 3.4, height: 5.5))
            }
        } else {
            switch style {
            case .smile:
                ctx.move(to: CGPoint(x: x - 7.5, y: y - 1))
                ctx.addQuadCurve(to: CGPoint(x: x + 7.5, y: y - 1), control: CGPoint(x: x, y: y + 5.5))
                ctx.strokePath()
            case .grin, .openHappy:
                let mPath = CGMutablePath()
                mPath.move(to: CGPoint(x: x - 8.5, y: y - 1.5))
                mPath.addLine(to: CGPoint(x: x + 8.5, y: y - 1.5))
                mPath.addQuadCurve(to: CGPoint(x: x - 8.5, y: y - 1.5), control: CGPoint(x: x, y: y + 9.5))
                ctx.setFillColor(NSColor(srgbRed: 0.68, green: 0.20, blue: 0.24, alpha: 1).cgColor)
                ctx.addPath(mPath)
                ctx.fillPath()
                ctx.setFillColor(NSColor(srgbRed: 1, green: 1, blue: 1, alpha: 1).cgColor)
                ctx.fill(CGRect(x: x - 6.5, y: y - 1.2, width: 13, height: 2.6))
            case .neutral:
                ctx.move(to: CGPoint(x: x - 6.5, y: y))
                ctx.addLine(to: CGPoint(x: x + 6.5, y: y))
                ctx.strokePath()
            case .smirk:
                ctx.move(to: CGPoint(x: x - 6, y: y + 1))
                ctx.addQuadCurve(to: CGPoint(x: x + 7.5, y: y - 2.5), control: CGPoint(x: x + 2, y: y + 2))
                ctx.strokePath()
            case .cat:
                ctx.move(to: CGPoint(x: x - 7, y: y))
                ctx.addQuadCurve(to: CGPoint(x: x, y: y + 1.5), control: CGPoint(x: x - 3.5, y: y + 4))
                ctx.addQuadCurve(to: CGPoint(x: x + 7, y: y), control: CGPoint(x: x + 3.5, y: y + 4))
                ctx.strokePath()
            case .pout:
                ctx.move(to: CGPoint(x: x - 5.5, y: y + 1.5))
                ctx.addQuadCurve(to: CGPoint(x: x + 5.5, y: y + 1.5), control: CGPoint(x: x, y: y - 2.5))
                ctx.strokePath()
            case .smallO:
                ctx.setFillColor(NSColor(srgbRed: 0.55, green: 0.18, blue: 0.22, alpha: 1).cgColor)
                ctx.fillEllipse(in: CGRect(x: x - 3.5, y: y - 3, width: 7, height: 7))
            }
        }
        ctx.restoreGState()
    }

    private static func drawHairFront(in ctx: CGContext, centerY: CGFloat, rx: CGFloat, ry: CGFloat, style: HairStyle, color: NSColor) {
        guard style != .bald else { return }
        ctx.saveGState()
        ctx.setFillColor(color.cgColor)

        let topY = centerY - ry
        switch style {
        case .buzz:
            let cap = CGMutablePath()
            cap.addArc(center: CGPoint(x: 0, y: centerY - 6), radius: rx + 0.5, startAngle: CGFloat.pi + 0.12, endAngle: -0.12, clockwise: false)
            cap.closeSubpath()
            ctx.addPath(cap)
            ctx.fillPath()
        case .afro:
            ctx.fillEllipse(in: CGRect(x: -rx - 10, y: topY - 14, width: (rx + 10) * 2, height: 46))
        case .spiky:
            let p = CGMutablePath()
            p.move(to: CGPoint(x: -rx - 1, y: centerY - 6))
            p.addLine(to: CGPoint(x: -rx - 4, y: topY + 6))
            p.addLine(to: CGPoint(x: -14, y: topY - 10))
            p.addLine(to: CGPoint(x: -4, y: topY - 1))
            p.addLine(to: CGPoint(x: 4, y: topY - 12))
            p.addLine(to: CGPoint(x: 15, y: topY - 1))
            p.addLine(to: CGPoint(x: rx + 3, y: topY + 5))
            p.addLine(to: CGPoint(x: rx + 1, y: centerY - 6))
            p.addQuadCurve(to: CGPoint(x: -rx - 1, y: centerY - 6), control: CGPoint(x: 0, y: topY + 18))
            p.closeSubpath()
            ctx.addPath(p)
            ctx.fillPath()
        case .messyCurly:
            let puffs: [(CGFloat, CGFloat, CGFloat)] = [
                (-18, -24, 13), (-6, -29, 14), (8, -28, 14),
                (19, -22, 12), (-23, -14, 10), (23, -14, 10)
            ]
            for (dx, dy, r) in puffs {
                ctx.fillEllipse(in: CGRect(x: dx - r, y: centerY + dy - r, width: r * 2, height: r * 2))
            }
        default:
            let p = CGMutablePath()
            p.move(to: CGPoint(x: -rx - 2, y: centerY - 4))
            p.addCurve(
                to: CGPoint(x: rx + 2, y: centerY - 4),
                control1: CGPoint(x: -rx - 4, y: topY - 14),
                control2: CGPoint(x: rx + 4, y: topY - 14)
            )
            p.addQuadCurve(to: CGPoint(x: 6, y: topY + 17), control: CGPoint(x: rx - 4, y: topY + 12))
            p.addQuadCurve(to: CGPoint(x: -rx - 2, y: centerY - 4), control: CGPoint(x: -8, y: topY + 21))
            p.closeSubpath()
            ctx.addPath(p)
            ctx.fillPath()

            ctx.setStrokeColor(MiiColor.adjust(color, factor: 0.30).withAlphaComponent(0.45).cgColor)
            ctx.setLineWidth(3.0)
            ctx.setLineCap(.round)
            ctx.addArc(center: CGPoint(x: 0, y: centerY - 10), radius: rx - 7, startAngle: CGFloat.pi + 0.5, endAngle: -0.6, clockwise: false)
            ctx.strokePath()
        }

        ctx.restoreGState()
    }

    private static func drawGlasses(in ctx: CGContext, eyeSpacing: CGFloat, eyeY: CGFloat, style: GlassesStyle, color: NSColor) {
        ctx.saveGState()
        ctx.setStrokeColor(color.cgColor)
        ctx.setLineWidth(2.1)
        let lensW: CGFloat = 14
        let lensH: CGFloat = (style == .round) ? 14 : 11
        let isShades = (style == .shades || style == .aviator)

        for side in [CGFloat(-1), CGFloat(1)] {
            let cx = side * eyeSpacing
            let rect = CGRect(x: cx - lensW * 0.5, y: eyeY - lensH * 0.5, width: lensW, height: lensH)
            let path = safeRoundedRectPath(rect, radius: style == .round ? lensW * 0.5 : 3)
            if isShades {
                ctx.setFillColor(NSColor(srgbRed: 0, green: 0, blue: 0, alpha: 0.75).cgColor)
                ctx.addPath(path)
                ctx.fillPath()
            }
            ctx.addPath(path)
            ctx.strokePath()
        }
        ctx.move(to: CGPoint(x: -eyeSpacing + lensW * 0.5, y: eyeY - 1))
        ctx.addLine(to: CGPoint(x: eyeSpacing - lensW * 0.5, y: eyeY - 1))
        ctx.strokePath()
        ctx.restoreGState()
    }

    private static func drawHat(in ctx: CGContext, centerY: CGFloat, rx: CGFloat, ry: CGFloat, style: HatStyle, color: NSColor) {
        let topY = centerY - ry
        ctx.saveGState()
        switch style {
        case .cap:
            ctx.setFillColor(color.cgColor)
            let dome = CGMutablePath()
            dome.addArc(center: CGPoint(x: 0, y: topY + 12), radius: rx + 1, startAngle: CGFloat.pi, endAngle: 0, clockwise: false)
            dome.closeSubpath()
            ctx.addPath(dome)
            ctx.fillPath()
            ctx.setFillColor(MiiColor.adjust(color, factor: -0.22).cgColor)
            ctx.fillEllipse(in: CGRect(x: -rx + 2, y: topY + 7, width: rx * 2 + 12, height: 9))
        case .beanie:
            ctx.setFillColor(color.cgColor)
            let dome = CGMutablePath()
            dome.addArc(center: CGPoint(x: 0, y: topY + 14), radius: rx + 2, startAngle: CGFloat.pi, endAngle: 0, clockwise: false)
            dome.closeSubpath()
            ctx.addPath(dome)
            ctx.fillPath()
            ctx.setFillColor(MiiColor.adjust(color, factor: -0.18).cgColor)
            let cuff = CGRect(x: -rx - 3, y: topY + 8, width: (rx + 3) * 2, height: 9)
            ctx.addPath(safeRoundedRectPath(cuff, radius: 4))
            ctx.fillPath()
        case .bucket:
            ctx.setFillColor(color.cgColor)
            ctx.fill(CGRect(x: -rx + 2, y: topY - 4, width: (rx - 2) * 2, height: 18))
            ctx.fillEllipse(in: CGRect(x: -rx - 10, y: topY + 8, width: (rx + 10) * 2, height: 10))
        case .crown:
            let p = CGMutablePath()
            p.move(to: CGPoint(x: -16, y: topY + 6))
            p.addLine(to: CGPoint(x: -18, y: topY - 12))
            p.addLine(to: CGPoint(x: -7, y: topY - 3))
            p.addLine(to: CGPoint(x: 0, y: topY - 16))
            p.addLine(to: CGPoint(x: 7, y: topY - 3))
            p.addLine(to: CGPoint(x: 18, y: topY - 12))
            p.addLine(to: CGPoint(x: 16, y: topY + 6))
            p.closeSubpath()
            ctx.setFillColor(MiiColor.nsColor(hex: "#FACC15").cgColor)
            ctx.addPath(p)
            ctx.fillPath()
        case .headphones:
            ctx.setStrokeColor(color.cgColor)
            ctx.setLineWidth(5)
            ctx.addArc(center: CGPoint(x: 0, y: centerY - 2), radius: rx + 4, startAngle: CGFloat.pi + 0.1, endAngle: -0.1, clockwise: false)
            ctx.strokePath()
            ctx.setFillColor(MiiColor.adjust(color, factor: -0.2).cgColor)
            ctx.fillEllipse(in: CGRect(x: -rx - 9, y: centerY - 9, width: 10, height: 20))
            ctx.fillEllipse(in: CGRect(x: rx - 1, y: centerY - 9, width: 10, height: 20))
        case .none:
            break
        }
        ctx.restoreGState()
    }

    // MARK: - Animated Need Visuals (Hunger, Boredom, Dirt/Stink/Flies, Sleep Zzz)

    private static func drawNeedOverlays(
        in ctx: CGContext,
        torsoMidY: CGFloat,
        headTopY: CGFloat,
        pose: MiiRenderPose,
        isHungry: Bool,
        isBored: Bool,
        dirtLevel: Double
    ) {
        if isHungry {
            let pulse = CGFloat(sin(pose.time * 9.0)) * 2.0
            ctx.saveGState()
            ctx.setStrokeColor(NSColor(srgbRed: 0.95, green: 0.55, blue: 0.22, alpha: 0.85).cgColor)
            ctx.setLineWidth(2.0)
            ctx.setLineCap(.round)
            for s in [CGFloat(-1), CGFloat(1)] {
                let startA: CGFloat = s > 0 ? -0.7 : (CGFloat.pi - 0.7)
                let endA: CGFloat = s > 0 ? 0.7 : (CGFloat.pi + 0.7)
                ctx.addArc(center: CGPoint(x: s * (26 + pulse), y: torsoMidY + 8), radius: 7, startAngle: startA, endAngle: endA, clockwise: false)
                ctx.strokePath()
            }
            ctx.restoreGState()
        }

        if dirtLevel > 0.35 {
            ctx.saveGState()
            ctx.setStrokeColor(NSColor(srgbRed: 0.45, green: 0.78, blue: 0.24, alpha: CGFloat(dirtLevel * 0.75)).cgColor)
            ctx.setLineWidth(2.0)
            ctx.setLineCap(.round)
            for idx in -1...1 {
                let bx = CGFloat(idx) * 14
                let wave = CGFloat(sin(pose.time * 3.5 + Double(idx))) * 3.0
                ctx.move(to: CGPoint(x: bx, y: headTopY - 2))
                ctx.addQuadCurve(
                    to: CGPoint(x: bx + wave, y: headTopY - 18),
                    control: CGPoint(x: bx - wave, y: headTopY - 10)
                )
                ctx.strokePath()
            }
            if dirtLevel > 0.62 {
                ctx.setFillColor(NSColor(srgbRed: 0.12, green: 0.12, blue: 0.14, alpha: 0.9).cgColor)
                for f in 0..<2 {
                    let angle = pose.time * 3.4 + Double(f) * 3.14
                    let fx = CGFloat(cos(angle)) * 34
                    let fy = headTopY + 6 + CGFloat(sin(angle * 1.7)) * 11
                    ctx.fillEllipse(in: CGRect(x: fx - 2.2, y: fy - 1.8, width: 4.4, height: 3.6))
                }
            }
            ctx.restoreGState()
        }

        if pose.isSleeping {
            let drift = CGFloat(sin(pose.time * 2.0)) * 3.0
            drawSmallText(text: "zZz", at: CGPoint(x: 24, y: headTopY - 10 + drift), color: NSColor.systemIndigo)
        } else if isBored {
            let drift = CGFloat(sin(pose.time * 2.2)) * 2.0
            drawSmallText(text: "...", at: CGPoint(x: 26, y: headTopY - 6 + drift), color: NSColor.secondaryLabelColor)
        }
    }

    private static func drawSmallText(text: String, at point: CGPoint, color: NSColor) {
        let attrs: [NSAttributedString.Key: Any] = [
            .font: NSFont.systemFont(ofSize: 13, weight: .bold),
            .foregroundColor: color
        ]
        (text as NSString).draw(at: point, withAttributes: attrs)
    }
}
