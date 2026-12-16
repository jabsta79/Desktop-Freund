import Foundation
import SwiftUI
import AVKit
import AVFoundation
import CoreMedia
import CoreVideo
import QuartzCore
import UIKit

// MARK: - Schwebender Picture-in-Picture (PiP) Modus über dem iPad-Homescreen & anderen Apps

@MainActor
public final class DeskMiiPiPController: NSObject, ObservableObject {
    @Published public private(set) var isPiPActive: Bool = false
    @Published public private(set) var isPiPPossible: Bool = false
    @Published public var statusMessage: String? = nil

    public let displayLayer: AVSampleBufferDisplayLayer = {
        let layer = AVSampleBufferDisplayLayer()
        layer.videoGravity = .resizeAspectFill
        return layer
    }()

    private var pipController: AVPictureInPictureController?
    private var frameTimer: Timer?
    private var startTime: Date = Date()
    private var walkX: CGFloat = 160
    private var walkDir: CGFloat = 1
    private weak var store: DeskMiiStore?

    private let frameWidth: Int = 360
    private let frameHeight: Int = 220

    public override init() {
        super.init()
        self.isPiPPossible = AVPictureInPictureController.isPictureInPictureSupported()
    }

    public func attach(store: DeskMiiStore) {
        self.store = store
    }

    private func configureAudioSession() {
        // Stumme Playback-Session mit .mixWithOthers, damit YouTube/Spotify auf dem iPad weiterlaufen!
        let session = AVAudioSession.sharedInstance()
        try? session.setCategory(.playback, mode: .moviePlayback, options: [.mixWithOthers])
        try? session.setActive(true)
    }

    private func ensurePiPController() -> AVPictureInPictureController? {
        if let existing = pipController {
            return existing
        }
        guard AVPictureInPictureController.isPictureInPictureSupported() else {
            isPiPPossible = false
            return nil
        }
        let contentSource = AVPictureInPictureController.ContentSource(
            sampleBufferDisplayLayer: displayLayer,
            playbackDelegate: self
        )
        let controller = AVPictureInPictureController(contentSource: contentSource)
        controller.delegate = self
        controller.canStartPictureInPictureAutomaticallyFromInline = true
        self.pipController = controller
        self.isPiPPossible = true
        return controller
    }

    public func togglePiP() {
        guard let pip = ensurePiPController() else {
            statusMessage = "Picture-in-Picture wird in diesem Modus nicht unterstützt."
            return
        }
        if pip.isPictureInPictureActive {
            pip.stopPictureInPicture()
        } else {
            configureAudioSession()
            startRenderingFrames()
            // Kurzer Delay, damit mindestens 1 Frame im DisplayLayer liegt bevor PiP startet
            Task { @MainActor [weak self] in
                try? await Task.sleep(nanoseconds: 140_000_000)
                self?.pipController?.startPictureInPicture()
            }
        }
    }

    private func startRenderingFrames() {
        frameTimer?.invalidate()
        renderSingleFrame()
        frameTimer = Timer.scheduledTimer(withTimeInterval: 1.0 / 15.0, repeats: true) { [weak self] _ in
            Task { @MainActor in
                self?.renderSingleFrame()
            }
        }
    }

    private func stopRenderingFrames() {
        frameTimer?.invalidate()
        frameTimer = nil
    }

    private func renderSingleFrame() {
        guard let save = store?.state else { return }
        let elapsed = Date().timeIntervalSince(startTime)

        if !save.isSleeping {
            walkX += walkDir * 2.1
            if walkX > CGFloat(frameWidth) - 70 { walkDir = -1 }
            if walkX < 70 { walkDir = 1 }
        }

        guard let sampleBuffer = makeSampleBuffer(save: save, elapsed: elapsed) else { return }
        if #available(iOS 17.0, *) {
            if displayLayer.sampleBufferRenderer.status == .failed {
                displayLayer.sampleBufferRenderer.flush()
            }
            displayLayer.sampleBufferRenderer.enqueue(sampleBuffer)
        } else {
            if displayLayer.status == .failed {
                displayLayer.flush()
            }
            displayLayer.enqueue(sampleBuffer)
        }
    }

    private func makeSampleBuffer(save: DeskMiiSaveData, elapsed: Double) -> CMSampleBuffer? {
        let attrs: [CFString: Any] = [
            kCVPixelBufferCGImageCompatibilityKey: true,
            kCVPixelBufferCGBitmapContextCompatibilityKey: true
        ]
        var pixelBufferOut: CVPixelBuffer?
        let status = CVPixelBufferCreate(
            kCFAllocatorDefault,
            frameWidth,
            frameHeight,
            kCVPixelFormatType_32BGRA,
            attrs as CFDictionary,
            &pixelBufferOut
        )
        guard status == kCVReturnSuccess, let pixelBuffer = pixelBufferOut else { return nil }

        CVPixelBufferLockBaseAddress(pixelBuffer, [])
        defer { CVPixelBufferUnlockBaseAddress(pixelBuffer, []) }

        guard let baseAddress = CVPixelBufferGetBaseAddress(pixelBuffer) else { return nil }
        let bytesPerRow = CVPixelBufferGetBytesPerRow(pixelBuffer)
        let colorSpace = CGColorSpaceCreateDeviceRGB()
        let bitmapInfo = CGBitmapInfo.byteOrder32Little.rawValue | CGImageAlphaInfo.premultipliedFirst.rawValue

        guard let ctx = CGContext(
            data: baseAddress,
            width: frameWidth,
            height: frameHeight,
            bitsPerComponent: 8,
            bytesPerRow: bytesPerRow,
            space: colorSpace,
            bitmapInfo: bitmapInfo
        ) else { return nil }

        // Flip Y-Achse für UIKit/CoreGraphics Top-Left Koordinaten
        ctx.translateBy(x: 0, y: CGFloat(frameHeight))
        ctx.scaleBy(x: 1, y: -1)

        // Sauberer iPad-Dock Hintergrund im PiP-Fenster
        let bgColors = save.darkMode
            ? [UIColor(red: 0.08, green: 0.10, blue: 0.15, alpha: 1).cgColor, UIColor(red: 0.13, green: 0.16, blue: 0.24, alpha: 1).cgColor]
            : [UIColor(red: 0.88, green: 0.94, blue: 0.99, alpha: 1).cgColor, UIColor(red: 0.96, green: 0.98, blue: 1.0, alpha: 1).cgColor]
        if let grad = CGGradient(colorsSpace: colorSpace, colors: bgColors as CFArray, locations: [0, 1]) {
            ctx.drawLinearGradient(grad, start: .zero, end: CGPoint(x: 0, y: CGFloat(frameHeight)), options: [])
        }

        // Mini-Dock Leiste unten
        ctx.setFillColor((save.darkMode ? UIColor.white.withAlphaComponent(0.10) : UIColor.black.withAlphaComponent(0.08)).cgColor)
        let dockRect = CGRect(x: 18, y: CGFloat(frameHeight) - 24, width: CGFloat(frameWidth) - 36, height: 14)
        ctx.addPath(UIBezierPath(roundedRect: dockRect, cornerRadius: 7).cgPath)
        ctx.fillPath()

        // Mii zeichnen
        var pose = MiiRenderPose()
        pose.x = walkX
        pose.feetY = CGFloat(frameHeight) - 22
        pose.scale = 1.02
        pose.facing = walkDir
        pose.walkPhase = CGFloat(elapsed * 6.5)
        pose.speedRatio = save.isSleeping ? 0 : 0.85
        pose.time = elapsed
        pose.isSleeping = save.isSleeping
        pose.isBlinking = Int(elapsed * 10) % 45 == 0
        pose.needs = save.needs

        DeskMiiRenderer.drawBuddy(in: ctx, profile: save.profile, pose: pose)

        // Mini-Status oben links (Name & Coins)
        UIGraphicsPushContext(ctx)
        let labelAttrs: [NSAttributedString.Key: Any] = [
            .font: UIFont.systemFont(ofSize: 13, weight: .bold),
            .foregroundColor: save.darkMode ? UIColor.white : UIColor(red: 0.10, green: 0.14, blue: 0.22, alpha: 1)
        ]
        ("\(save.profile.name) · \(save.progress.coins) $" as NSString).draw(at: CGPoint(x: 14, y: 10), withAttributes: labelAttrs)
        UIGraphicsPopContext()

        var formatDesc: CMVideoFormatDescription?
        guard CMVideoFormatDescriptionCreateForImageBuffer(
            allocator: kCFAllocatorDefault,
            imageBuffer: pixelBuffer,
            formatDescriptionOut: &formatDesc
        ) == noErr, let formatDesc else { return nil }

        let nowCM = CMTime(seconds: CACurrentMediaTime(), preferredTimescale: 600)
        var timing = CMSampleTimingInfo(
            duration: CMTime(value: 1, timescale: 15),
            presentationTimeStamp: nowCM,
            decodeTimeStamp: .invalid
        )

        var sampleBufferOut: CMSampleBuffer?
        let createStatus = CMSampleBufferCreateReadyWithImageBuffer(
            allocator: kCFAllocatorDefault,
            imageBuffer: pixelBuffer,
            formatDescription: formatDesc,
            sampleTiming: &timing,
            sampleBufferOut: &sampleBufferOut
        )
        guard createStatus == noErr, let sampleBuffer = sampleBufferOut else { return nil }

        if let attachments = CMSampleBufferGetSampleAttachmentsArray(sampleBuffer, createIfNecessary: true) {
            let dict = unsafeBitCast(CFArrayGetValueAtIndex(attachments, 0), to: CFMutableDictionary.self)
            CFDictionarySetValue(
                dict,
                Unmanaged.passUnretained(kCMSampleAttachmentKey_DisplayImmediately).toOpaque(),
                Unmanaged.passUnretained(kCFBooleanTrue).toOpaque()
            )
        }
        return sampleBuffer
    }
}

// MARK: - AVPictureInPicture Delegates

extension DeskMiiPiPController: AVPictureInPictureControllerDelegate {
    public nonisolated func pictureInPictureControllerDidStartPictureInPicture(_ pictureInPictureController: AVPictureInPictureController) {
        Task { @MainActor in
            self.isPiPActive = true
            self.statusMessage = nil
        }
    }

    public nonisolated func pictureInPictureControllerDidStopPictureInPicture(_ pictureInPictureController: AVPictureInPictureController) {
        Task { @MainActor in
            self.isPiPActive = false
            self.stopRenderingFrames()
        }
    }

    public nonisolated func pictureInPictureController(_ pictureInPictureController: AVPictureInPictureController, failedToStartPictureInPictureWithError error: Error) {
        Task { @MainActor in
            self.isPiPActive = false
            self.stopRenderingFrames()
            self.statusMessage = "PiP konnte nicht gestartet werden: \(error.localizedDescription)"
        }
    }
}

extension DeskMiiPiPController: AVPictureInPictureSampleBufferPlaybackDelegate {
    public nonisolated func pictureInPictureController(_ pictureInPictureController: AVPictureInPictureController, setPlaying playing: Bool) {}

    public nonisolated func pictureInPictureControllerTimeRangeForPlayback(_ pictureInPictureController: AVPictureInPictureController) -> CMTimeRange {
        CMTimeRange(start: .zero, duration: .positiveInfinity)
    }

    public nonisolated func pictureInPictureControllerIsPlaybackPaused(_ pictureInPictureController: AVPictureInPictureController) -> Bool {
        false
    }

    public nonisolated func pictureInPictureController(_ pictureInPictureController: AVPictureInPictureController, didTransitionToRenderSize newRenderSize: CMVideoDimensions) {}

    public nonisolated func pictureInPictureController(_ pictureInPictureController: AVPictureInPictureController, skipByInterval skipInterval: CMTime, completion completionHandler: @escaping () -> Void) {
        completionHandler()
    }
}

// MARK: - Unsichtbare PiP-Host-View (Pflicht für iPadOS PiP-Lebenszyklus)

public struct PiPHostLayerView: UIViewRepresentable {
    public let displayLayer: AVSampleBufferDisplayLayer

    public init(displayLayer: AVSampleBufferDisplayLayer) {
        self.displayLayer = displayLayer
    }

    public func makeUIView(context: Context) -> UIView {
        let view = PiPLayerContainerView()
        view.backgroundColor = .clear
        view.isUserInteractionEnabled = false
        view.attach(displayLayer)
        return view
    }

    public func updateUIView(_ uiView: UIView, context: Context) {}

    private final class PiPLayerContainerView: UIView {
        private var hostedLayer: AVSampleBufferDisplayLayer?

        func attach(_ layer: AVSampleBufferDisplayLayer) {
            hostedLayer = layer
            self.layer.addSublayer(layer)
        }

        override func layoutSubviews() {
            super.layoutSubviews()
            hostedLayer?.frame = bounds
        }
    }
}
