import Foundation
import Combine
import CoreGraphics

// MARK: - Interactive iPad Stage Entities

public struct DeskWindowCard: Identifiable, Sendable {
    public let id: UUID
    public var title: String
    public var subtitle: String
    public var kind: ActivityKind
    public var accentHex: String
    public var frame: CGRect
    public var zIndex: Int

    public init(
        id: UUID = UUID(),
        title: String,
        subtitle: String,
        kind: ActivityKind,
        accentHex: String,
        frame: CGRect,
        zIndex: Int
    ) {
        self.id = id
        self.title = title
        self.subtitle = subtitle
        self.kind = kind
        self.accentHex = accentHex
        self.frame = frame
        self.zIndex = zIndex
    }
}

public struct FloorFoodItem: Identifiable, Sendable {
    public let id: UUID = UUID()
    public let food: FoodItem
    public var x: CGFloat
    public var y: CGFloat
    public var vy: CGFloat
}

public struct SoapBubbleParticle: Identifiable, Sendable {
    public let id: UUID = UUID()
    public var x: CGFloat
    public var y: CGFloat
    public var radius: CGFloat
    public var life: Double
}

public struct ToyBallState: Sendable {
    public var active: Bool = false
    public var x: CGFloat = 0
    public var y: CGFloat = 0
    public var vx: CGFloat = 0
    public var vy: CGFloat = 0
}

public enum BuddyAIState: Sendable {
    case idle
    case walking
    case approachClimb(windowID: UUID, climbEdgeX: CGFloat, targetTopY: CGFloat)
    case climbing(windowID: UUID, climbEdgeX: CGFloat, targetTopY: CGFloat)
    case perched(windowID: UUID, sitTimer: Double)
    case falling
    case chasingFood(foodID: UUID)
    case chasingBall
    case pickedUp
}

// MARK: - 60-FPS Physics, Climbing Priority & Needs Engine

@MainActor
public final class DeskMiiEngine: ObservableObject {
    @Published public var x: CGFloat = 340
    @Published public var feetY: CGFloat = 500
    @Published public var vx: CGFloat = 0
    @Published public var vy: CGFloat = 0
    @Published public var facing: CGFloat = 1
    @Published public var walkPhase: CGFloat = 0
    @Published public var aiState: BuddyAIState = .idle
    @Published public var speechText: String = "Hey! Zieh ein Fenster über mich zum Klettern!"
    @Published public var speechTimer: Double = 5.0
    @Published public var isBlinking: Bool = false
    @Published public var spongeMode: Bool = false

    @Published public var windows: [DeskWindowCard] = []
    @Published public var floorFoods: [FloorFoodItem] = []
    @Published public var bubbles: [SoapBubbleParticle] = []
    @Published public var ball: ToyBallState = ToyBallState()

    public var stageSize: CGSize = CGSize(width: 1024, height: 768)
    public var dockTopY: CGFloat { max(180, stageSize.height - 62) }

    @Published public private(set) var elapsed: Double = 0
    private var idleCoinAccum: Double = 0
    private var activeCoinAccum: Double = 0
    private var persistAccum: Double = 0
    private var wanderTargetX: CGFloat = 340
    private var stateTimer: Double = 2.5
    private var overlapAccum: Double = 0
    private var lastFrameDate: Date = Date()
    private var topZIndex: Int = 10
    private var loopTimer: Timer?

    public init() {}

    public func startLoop(store: DeskMiiStore) {
        stopLoop()
        lastFrameDate = Date()
        loopTimer = Timer.scheduledTimer(withTimeInterval: 1.0 / 60.0, repeats: true) { [weak self, weak store] _ in
            Task { @MainActor in
                guard let self, let store else { return }
                self.step(now: Date(), store: store)
            }
        }
    }

    public func stopLoop() {
        loopTimer?.invalidate()
        loopTimer = nil
    }

    public func configureInitialStage(size: CGSize) {
        guard size.width > 100 && size.height > 100 else { return }
        let wasEmpty = windows.isEmpty
        stageSize = size
        if wasEmpty {
            x = size.width * 0.48
            feetY = dockTopY
            wanderTargetX = x
            spawnDefaultWindows()
        } else {
            x = min(max(50, x), size.width - 50)
            if case .perched = aiState {
                // Bleibt auf dem Fenster sitzen
            } else if feetY > dockTopY {
                feetY = dockTopY
            }
        }
    }

    public func spawnDefaultWindows() {
        let w = min(310, stageSize.width * 0.34)
        let h: CGFloat = 200
        windows = [
            DeskWindowCard(
                title: "Notizen",
                subtitle: "Kletter-Ziel · Zieh mich über den Mii",
                kind: .mail,
                accentHex: "#F59E0B",
                frame: CGRect(x: max(28, stageSize.width * 0.08), y: max(100, stageSize.height * 0.24), width: w, height: h),
                zIndex: 1
            ),
            DeskWindowCard(
                title: "Video-Player",
                subtitle: "Fenster schließen → Mii fällt aufs Dock!",
                kind: .video,
                accentHex: "#3B82F6",
                frame: CGRect(x: max(40, stageSize.width - w - 42), y: max(120, stageSize.height * 0.30), width: w, height: h),
                zIndex: 2
            )
        ]
        topZIndex = 3
    }

    public func addWindow(kind: ActivityKind) {
        topZIndex += 1
        let w = min(320, stageSize.width * 0.35)
        let h: CGFloat = 200
        let offset = CGFloat((windows.count % 4) * 32)
        let title: String
        let accent: String
        switch kind {
        case .video: title = "Video"; accent = "#EF4444"
        case .music: title = "Musik"; accent = "#EC4899"
        case .doc: title = "Lesen"; accent = "#10B981"
        default: title = "Notizen"; accent = "#3B82F6"
        }
        let card = DeskWindowCard(
            title: title,
            subtitle: "Zieh mich hin & her oder schließe mich",
            kind: kind,
            accentHex: accent,
            frame: CGRect(
                x: min(stageSize.width - w - 24, max(24, x - w * 0.5 + offset)),
                y: min(dockTopY - h - 24, max(96, stageSize.height * 0.28 + offset)),
                width: w,
                height: h
            ),
            zIndex: topZIndex
        )
        windows.append(card)
        say("Oh, ein neues Fenster! Ich kletter gleich hoch!")
    }

    public func bringToFront(windowID: UUID) {
        guard let idx = windows.firstIndex(where: { $0.id == windowID }) else { return }
        topZIndex += 1
        windows[idx].zIndex = topZIndex
    }

    public func moveWindow(windowID: UUID, by translation: CGSize, initialOrigin: CGPoint) {
        guard let idx = windows.firstIndex(where: { $0.id == windowID }) else { return }
        let card = windows[idx]
        let newX = min(max(12, initialOrigin.x + translation.width), stageSize.width - card.frame.width - 12)
        let newY = min(max(76, initialOrigin.y + translation.height), dockTopY - card.frame.height - 8)
        let dx = newX - card.frame.origin.x
        windows[idx].frame.origin = CGPoint(x: newX, y: newY)

        // Wenn Mii oben drauf sitzt, bewegt er sich bündig mit!
        if case .perched(let perchedID, _) = aiState, perchedID == windowID {
            x = min(max(newX + 26, x + dx), newX + card.frame.width - 26)
            feetY = newY
        }
    }

    public func closeWindow(windowID: UUID) {
        windows.removeAll { $0.id == windowID }
        // Realistische Physik: Wenn das Fenster unter dem Mii geschlossen wird, fällt er aufs Dock!
        switch aiState {
        case .perched(let id, _), .climbing(let id, _, _), .approachClimb(let id, _, _):
            if id == windowID {
                aiState = .falling
                vy = -60
                say("Whoa! Wo ist mein Fenster hin?!")
            }
        default:
            break
        }
    }

    public func triggerClimbNearestWindow() {
        guard let target = windows.sorted(by: { $0.zIndex > $1.zIndex }).first else {
            say("Öffne erst ein Fenster zum Klettern!")
            return
        }
        startClimbing(window: target)
    }

    public func descendToDock() {
        if feetY < dockTopY - 6 {
            aiState = .falling
            vy = -80
            say("Ab nach unten aufs Dock!")
        }
    }

    public func dropFoodOnFloor(_ food: FoodItem) {
        let dropX = min(max(60, x + (facing * 90)), stageSize.width - 60)
        floorFoods.append(FloorFoodItem(food: food, x: dropX, y: max(110, feetY - 120), vy: 0))
        say("Ooh, \(food.name)! Ich komme!")
    }

    public func throwBall() {
        ball = ToyBallState(
            active: true,
            x: x,
            y: max(110, feetY - 110),
            vx: (Bool.random() ? 1 : -1) * 280,
            vy: -320
        )
        say("Ball! Ich fang ihn!")
    }

    public func scrubAt(point: CGPoint, store: DeskMiiStore) {
        let dist = hypot(point.x - x, point.y - (feetY - 64))
        guard dist < 72 else { return }
        bubbles.append(SoapBubbleParticle(
            x: point.x + CGFloat.random(in: -14...14),
            y: point.y + CGFloat.random(in: -14...14),
            radius: CGFloat.random(in: 5...12),
            life: 1.0
        ))
        store.state.needs.hygiene = min(100, store.state.needs.hygiene + 1.6)
        store.state.needs.happiness = min(100, store.state.needs.happiness + 0.35)
        if Int.random(in: 0..<18) == 0 {
            say("Blubb blubb! Das kitzelt!")
        }
    }

    public func beginDragBuddy() {
        aiState = .pickedUp
        vx = 0
        vy = 0
    }

    public func dragBuddy(to point: CGPoint) {
        x = min(max(44, point.x), stageSize.width - 44)
        feetY = min(max(130, point.y + 52), dockTopY)
    }

    public func releaseBuddy(velocity: CGSize) {
        vx = max(-420, min(420, velocity.width * 0.45))
        vy = max(-460, min(200, velocity.height * 0.35))
        aiState = .falling
    }

    public func say(_ text: String, duration: Double = 4.2) {
        speechText = text
        speechTimer = duration
    }

    // MARK: - Main Simulation Tick (60 FPS)

    public func step(now: Date, store: DeskMiiStore) {
        let dt = min(0.05, max(0.001, now.timeIntervalSince(lastFrameDate)))
        lastFrameDate = now
        elapsed += dt

        // Blinzeln
        isBlinking = sin(elapsed * 0.9) > 0.985

        // Sprechblase abbauen
        if speechTimer > 0 {
            speechTimer = max(0, speechTimer - dt)
        }

        // Bedürfnisse & Coins aktualisieren
        let isWorking = store.state.manualActivity != .none
        store.tickRealtime(dt: dt, isActiveWork: isWorking)

        idleCoinAccum += dt
        if idleCoinAccum >= 15.0 {
            idleCoinAccum = 0
            store.earnCoins(1)
        }
        if isWorking {
            activeCoinAccum += dt
            if activeCoinAccum >= 8.0 {
                activeCoinAccum = 0
                store.earnCoins(4)
            }
        }
        persistAccum += dt
        if persistAccum >= 12.0 {
            persistAccum = 0
            store.persist(reloadWidgets: false)
        }

        // Seifenblasen animieren
        for i in bubbles.indices.reversed() {
            bubbles[i].y -= CGFloat(dt * 34)
            bubbles[i].life -= dt * 1.1
            if bubbles[i].life <= 0 { bubbles.remove(at: i) }
        }

        // Boden-Essen Physik
        for i in floorFoods.indices {
            if floorFoods[i].y < dockTopY - 12 {
                floorFoods[i].vy += CGFloat(920 * dt)
                floorFoods[i].y = min(dockTopY - 12, floorFoods[i].y + floorFoods[i].vy * CGFloat(dt))
            }
        }

        // Ball-Physik
        if ball.active {
            ball.vy += CGFloat(920 * dt)
            ball.x += ball.vx * CGFloat(dt)
            ball.y += ball.vy * CGFloat(dt)
            if ball.x < 24 { ball.x = 24; ball.vx = abs(ball.vx) * 0.78 }
            if ball.x > stageSize.width - 24 { ball.x = stageSize.width - 24; ball.vx = -abs(ball.vx) * 0.78 }
            if ball.y > dockTopY - 14 {
                ball.y = dockTopY - 14
                ball.vy = -abs(ball.vy) * 0.68
                ball.vx *= 0.92
                if abs(ball.vy) < 40 && abs(ball.vx) < 25 {
                    ball.active = false
                }
            }
        }

        // Wenn Mii schläft oder hochgehoben ist, keine KI-Bewegung
        if store.state.isSleeping {
            if feetY < dockTopY - 4 {
                aiState = .falling
            } else {
                aiState = .idle
                vx = 0
            }
            return
        }
        if case .pickedUp = aiState { return }

        // PRIORITÄT 1: Überdeckendes Fenster erkennen → sofort Klettern priorisieren!
        if case .climbing = aiState {
            // Bereits am Klettern
        } else if case .approachClimb = aiState {
            // Läuft bereits zur Kletterkante
        } else if case .falling = aiState {
            // Fällt noch
        } else if let coveringWindow = findCoveringWindowOverBuddy() {
            overlapAccum += dt
            if overlapAccum >= 0.45 {
                overlapAccum = 0
                startClimbing(window: coveringWindow)
            }
        } else {
            overlapAccum = 0
        }

        // KI-Zustandsmaschine
        switch aiState {
        case .falling:
            vy += CGFloat(980 * dt)
            x = min(max(36, x + vx * CGFloat(dt)), stageSize.width - 36)
            let nextY = feetY + vy * CGFloat(dt)

            // Prüfen, ob Mii auf einer Fenster-Oberkante landet
            if vy > 0, let landingWin = windows.sorted(by: { $0.zIndex > $1.zIndex }).first(where: { win in
                x >= win.frame.minX + 18 && x <= win.frame.maxX - 18 &&
                feetY <= win.frame.minY + 12 && nextY >= win.frame.minY
            }) {
                feetY = landingWin.frame.minY
                vy = 0
                vx = 0
                aiState = .perched(windowID: landingWin.id, sitTimer: Double.random(in: 18...32))
                return
            }

            if nextY >= dockTopY {
                feetY = dockTopY
                vy = 0
                vx *= 0.4
                aiState = .idle
                stateTimer = Double.random(in: 2.0...4.5)
            } else {
                feetY = nextY
            }

        case .approachClimb(let winID, _, _):
            guard let win = windows.first(where: { $0.id == winID }) else {
                aiState = .idle
                return
            }
            let leftDist = abs(x - (win.frame.minX - 6))
            let rightDist = abs(x - (win.frame.maxX + 6))
            let edgeX = leftDist <= rightDist ? (win.frame.minX - 6) : (win.frame.maxX + 6)
            let diff = edgeX - x
            if abs(diff) <= 8 {
                x = edgeX
                facing = edgeX < win.frame.midX ? 1 : -1
                aiState = .climbing(windowID: winID, climbEdgeX: edgeX, targetTopY: win.frame.minY)
            } else {
                facing = diff > 0 ? 1 : -1
                x += facing * CGFloat(135 * dt)
                walkPhase += CGFloat(dt * 9.5)
            }

        case .climbing(let winID, _, _):
            guard let win = windows.first(where: { $0.id == winID }) else {
                aiState = .falling
                return
            }
            let targetY = win.frame.minY
            if feetY > targetY + 4 {
                feetY = max(targetY, feetY - CGFloat(115 * dt))
            } else {
                feetY = targetY
                // Bündig oben drauf steigen
                x = x < win.frame.midX ? (win.frame.minX + 38) : (win.frame.maxX - 38)
                aiState = .perched(windowID: winID, sitTimer: Double.random(in: 22...38))
                say("Geschafft! Tolle Aussicht hier oben!")
            }

        case .perched(let winID, var sitTimer):
            guard let win = windows.first(where: { $0.id == winID }) else {
                aiState = .falling
                return
            }
            // Immer exakt bündig auf der oberen Fensterkante bleiben
            feetY = win.frame.minY
            sitTimer -= dt
            if sitTimer <= 0 {
                aiState = .falling
                vy = -90
            } else {
                aiState = .perched(windowID: winID, sitTimer: sitTimer)
            }

        case .chasingFood(let foodID):
            guard let idx = floorFoods.firstIndex(where: { $0.id == foodID }) else {
                aiState = .idle
                return
            }
            let diff = floorFoods[idx].x - x
            if abs(diff) < 26 {
                let eaten = floorFoods.remove(at: idx).food
                _ = store.feed(eaten)
                say("Mmh, \(eaten.name)! Direkt verputzt!")
                aiState = .idle
            } else {
                facing = diff > 0 ? 1 : -1
                x += facing * CGFloat(140 * dt)
                walkPhase += CGFloat(dt * 10.0)
            }

        case .chasingBall:
            guard ball.active else {
                aiState = .idle
                return
            }
            let diff = ball.x - x
            if abs(diff) < 34 && abs(ball.y - (feetY - 30)) < 55 {
                ball.vy = -310
                ball.vx = (diff >= 0 ? 1 : -1) * 260
                store.state.needs.happiness = min(100, store.state.needs.happiness + 8)
                store.earnCoins(2)
                say("Treffer! (+2 $)")
            } else {
                facing = diff > 0 ? 1 : -1
                x += facing * CGFloat(155 * dt)
                walkPhase += CGFloat(dt * 11.0)
            }

        case .walking:
            let diff = wanderTargetX - x
            if abs(diff) < 10 {
                aiState = .idle
                stateTimer = Double.random(in: 3.0...6.5)
            } else {
                facing = diff > 0 ? 1 : -1
                x += facing * CGFloat(92 * dt)
                walkPhase += CGFloat(dt * 7.5)
            }

        case .idle:
            // Boden-Essen oder Ball priorisieren, wenn vorhanden
            if let firstFood = floorFoods.first {
                aiState = .chasingFood(foodID: firstFood.id)
                return
            }
            if ball.active {
                aiState = .chasingBall
                return
            }

            stateTimer -= dt
            if stateTimer <= 0 {
                let roll = Double.random(in: 0...1)
                if roll < 0.25, let win = windows.randomElement() {
                    startClimbing(window: win)
                } else {
                    wanderTargetX = CGFloat.random(in: 64...(max(65, stageSize.width - 64)))
                    aiState = .walking
                }
                if Double.random(in: 0...1) < 0.35 && speechTimer <= 0 {
                    say(DeskMiiCatalog.idleLines.randomElement() ?? "Alles top!")
                }
            }

        case .pickedUp:
            break
        }
    }

    private func startClimbing(window: DeskWindowCard) {
        let edgeX = abs(x - window.frame.minX) <= abs(x - window.frame.maxX)
            ? (window.frame.minX - 6)
            : (window.frame.maxX + 6)
        aiState = .approachClimb(windowID: window.id, climbEdgeX: edgeX, targetTopY: window.frame.minY)
    }

    private func findCoveringWindowOverBuddy() -> DeskWindowCard? {
        let buddyCenter = CGPoint(x: x, y: feetY - 58)
        let currentPerchedID: UUID?
        if case .perched(let id, _) = aiState {
            currentPerchedID = id
        } else {
            currentPerchedID = nil
        }

        return windows
            .sorted(by: { $0.zIndex > $1.zIndex })
            .first { win in
                if win.id == currentPerchedID { return false }
                return win.frame.insetBy(dx: -8, dy: -8).contains(buddyCenter)
            }
    }

    public func makeRenderPose(store: DeskMiiStore) -> MiiRenderPose {
        var pose = MiiRenderPose()
        pose.x = x
        pose.feetY = feetY
        pose.scale = 1.05
        pose.facing = facing
        pose.walkPhase = walkPhase
        pose.time = elapsed
        pose.isSleeping = store.state.isSleeping
        pose.isBlinking = isBlinking
        pose.needs = store.state.needs

        switch aiState {
        case .walking, .approachClimb, .chasingFood, .chasingBall:
            pose.speedRatio = 1.0
        case .climbing:
            pose.isClimbing = true
            pose.speedRatio = 1.0
        case .perched:
            pose.isSitting = true
            pose.speedRatio = 0
        case .pickedUp:
            pose.isPickedUp = true
            pose.speedRatio = 0
        default:
            pose.speedRatio = 0
        }
        return pose
    }
}
