import Foundation
import Combine
import CoreGraphics

// MARK: - Desktop Entities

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
    case approachClimb(windowID: CGWindowID)
    case climbing(windowID: CGWindowID)
    case perched(windowID: CGWindowID, sitTimer: Double, offsetRatio: CGFloat)
    case falling
    case chasingFood(foodID: UUID)
    case chasingBall
    case pickedUp
}

// MARK: - Real macOS Desktop Physics, Window-Climbing Priority & Work Engine

@MainActor
public final class DeskMiiEngine: ObservableObject {
    @Published public var x: CGFloat = 420
    @Published public var feetY: CGFloat = 760
    @Published public var vx: CGFloat = 0
    @Published public var vy: CGFloat = 0
    @Published public var facing: CGFloat = 1
    @Published public var walkPhase: CGFloat = 0
    @Published public var aiState: BuddyAIState = .idle
    @Published public var speechText: String = "Hey! Ich wohne jetzt direkt auf deinem MacBook!"
    @Published public var speechTimer: Double = 5.5
    @Published public var isBlinking: Bool = false
    @Published public var isWorking: Bool = false
    @Published public var spongeMode: Bool = false

    @Published public var realWindows: [MacWindowInfo] = []
    @Published public var floorFoods: [FloorFoodItem] = []
    @Published public var bubbles: [SoapBubbleParticle] = []
    @Published public var ball: ToyBallState = ToyBallState()

    public var metrics: MacScreenMetrics = MacWindowTracker.currentScreenMetrics()
    public let typingMonitor = GlobalTypingMonitor()

    @Published public private(set) var elapsed: Double = 0
    private var idleCoinAccum: Double = 0
    private var workCoinAccum: Double = 0
    private var windowPollAccum: Double = 0
    private var persistAccum: Double = 0
    private var overlapAccum: Double = 0
    private var wanderTargetX: CGFloat = 420
    private var stateTimer: Double = 3.5
    private var lastFrameDate: Date = Date()
    private var loopTimer: Timer?
    private var lastDragPoint: CGPoint = .zero
    private var dragVelocity: CGVector = .zero

    public init() {
        refreshScreenMetrics(resetPosition: true)
    }

    public func refreshScreenMetrics(resetPosition: Bool = false) {
        metrics = MacWindowTracker.currentScreenMetrics()
        if resetPosition {
            x = metrics.width * 0.5
            feetY = metrics.dockTopY
            wanderTargetX = x
        } else {
            x = min(max(44, x), metrics.width - 44)
            if case .perched = aiState {
                // Bleibt auf dem echten Fenster sitzen
            } else if feetY > metrics.dockTopY {
                feetY = metrics.dockTopY
            }
        }
    }

    public func startLoop(store: DeskMiiStore) {
        stopLoop()
        typingMonitor.start()
        realWindows = MacWindowTracker.fetchVisibleWindows(metrics: metrics)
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
        typingMonitor.stop()
    }

    public func say(_ text: String, duration: Double = 4.4) {
        speechText = text
        speechTimer = duration
    }

    public func triggerClimbNearestWindow() {
        realWindows = MacWindowTracker.fetchVisibleWindows(metrics: metrics)
        guard let target = realWindows.first(where: { $0.frame.minY > metrics.menuBarBottomY + 26 }) else {
            say("Öffne erst ein Fenster (z. B. Safari oder Finder) zum Klettern!")
            return
        }
        aiState = .approachClimb(windowID: target.id)
        say("Auf geht's hoch auf \(target.ownerName)!")
    }

    public func descendToDock() {
        if feetY < metrics.dockTopY - 8 {
            aiState = .falling
            vy = -70
            say("Runter aufs Dock!")
        }
    }

    public func dropFoodOnFloor(_ food: FoodItem) {
        let dropX = min(max(70, x + (facing * 110)), metrics.width - 70)
        floorFoods.append(FloorFoodItem(food: food, x: dropX, y: max(metrics.menuBarBottomY + 40, feetY - 140), vy: 0))
        say("Ooh, \(food.name)! Ich hol's mir!")
    }

    public func throwBall() {
        ball = ToyBallState(
            active: true,
            x: x,
            y: max(metrics.menuBarBottomY + 50, feetY - 120),
            vx: (Bool.random() ? 1 : -1) * 320,
            vy: -340
        )
        say("Ball! Ich fang ihn!")
    }

    public func scrubAt(point: CGPoint, store: DeskMiiStore) {
        let dist = hypot(point.x - x, point.y - (feetY - 64))
        guard dist < 76 else { return }
        bubbles.append(SoapBubbleParticle(
            x: point.x + CGFloat.random(in: -14...14),
            y: point.y + CGFloat.random(in: -14...14),
            radius: CGFloat.random(in: 5...12),
            life: 1.0
        ))
        store.state.needs.hygiene = min(100, store.state.needs.hygiene + 1.8)
        store.state.needs.happiness = min(100, store.state.needs.happiness + 0.35)
        if Int.random(in: 0..<18) == 0 {
            say("Blubb blubb! Wieder blitzsauber!")
        }
    }

    public func beginDragBuddy(at point: CGPoint) {
        aiState = .pickedUp
        vx = 0
        vy = 0
        lastDragPoint = point
        dragVelocity = .zero
    }

    public func dragBuddy(to point: CGPoint) {
        dragVelocity = CGVector(dx: (point.x - lastDragPoint.x) * 28, dy: (point.y - lastDragPoint.y) * 28)
        lastDragPoint = point
        x = min(max(44, point.x), metrics.width - 44)
        feetY = min(max(metrics.menuBarBottomY + 90, point.y + 52), metrics.dockTopY)
    }

    public func releaseBuddy() {
        vx = max(-520, min(520, dragVelocity.dx))
        vy = max(-520, min(220, dragVelocity.dy))
        aiState = .falling
    }

    public func buddyHitRect() -> CGRect {
        CGRect(x: x - 54, y: feetY - 142, width: 108, height: 152)
    }

    // MARK: - 60-FPS Simulation Step

    public func step(now: Date, store: DeskMiiStore) {
        let dt = min(0.05, max(0.001, now.timeIntervalSince(lastFrameDate)))
        lastFrameDate = now
        elapsed += dt

        isBlinking = sin(elapsed * 0.9) > 0.985
        if speechTimer > 0 { speechTimer = max(0, speechTimer - dt) }

        // Echte macOS-Fenster regelmäßig aktualisieren (~8 Hz)
        windowPollAccum += dt
        if windowPollAccum >= 0.12 {
            windowPollAccum = 0
            realWindows = MacWindowTracker.fetchVisibleWindows(metrics: metrics)
        }

        // Konsistente Arbeitsanimation NUR wenn wirklich aktiv getippt wird
        let typingNow = !store.state.isSleeping && typingMonitor.isActivelyTyping(now: now)
        isWorking = typingNow

        // Bedürfnisse & Coins (4$ pro aktivem Work-Tick, 1$ alle 15 Sek. im Idle)
        store.tickRealtime(dt: dt)
        idleCoinAccum += dt
        if idleCoinAccum >= 15.0 {
            idleCoinAccum = 0
            store.earnCoins(1)
        }
        if isWorking {
            workCoinAccum += dt
            if workCoinAccum >= 7.0 {
                workCoinAccum = 0
                store.earnCoins(4)
                if speechTimer <= 0 && Double.random(in: 0...1) < 0.45 {
                    say(DeskMiiCatalog.workLines.randomElement() ?? "Fleißig dabei! (+4 $)")
                }
            }
        }
        persistAccum += dt
        if persistAccum >= 12.0 {
            persistAccum = 0
            store.persist()
        }

        // Seifenblasen
        for i in bubbles.indices.reversed() {
            bubbles[i].y -= CGFloat(dt * 36)
            bubbles[i].life -= dt * 1.15
            if bubbles[i].life <= 0 { bubbles.remove(at: i) }
        }

        // Boden-Essen
        for i in floorFoods.indices {
            if floorFoods[i].y < metrics.dockTopY - 12 {
                floorFoods[i].vy += CGFloat(920 * dt)
                floorFoods[i].y = min(metrics.dockTopY - 12, floorFoods[i].y + floorFoods[i].vy * CGFloat(dt))
            }
        }

        // Ball
        if ball.active {
            ball.vy += CGFloat(920 * dt)
            ball.x += ball.vx * CGFloat(dt)
            ball.y += ball.vy * CGFloat(dt)
            if ball.x < 24 { ball.x = 24; ball.vx = abs(ball.vx) * 0.78 }
            if ball.x > metrics.width - 24 { ball.x = metrics.width - 24; ball.vx = -abs(ball.vx) * 0.78 }
            if ball.y > metrics.dockTopY - 14 {
                ball.y = metrics.dockTopY - 14
                ball.vy = -abs(ball.vy) * 0.68
                ball.vx *= 0.92
                if abs(ball.vy) < 40 && abs(ball.vx) < 25 {
                    ball.active = false
                }
            }
        }

        if store.state.isSleeping {
            if feetY < metrics.dockTopY - 4 {
                aiState = .falling
            } else {
                aiState = .idle
                vx = 0
            }
            return
        }
        if case .pickedUp = aiState { return }

        // PRIORITÄT 1: Neues / überdeckendes echtes Mac-Fenster über dem Mii → sofort Klettern priorisieren!
        switch aiState {
        case .climbing, .approachClimb, .falling:
            overlapAccum = 0
        default:
            if let coveringWindow = findCoveringWindowOverBuddy() {
                overlapAccum += dt
                if overlapAccum >= 0.35 {
                    overlapAccum = 0
                    aiState = .approachClimb(windowID: coveringWindow.id)
                    if speechTimer <= 0 {
                        say("Oh, \(coveringWindow.ownerName)! Ich kletter hoch!")
                    }
                }
            } else {
                overlapAccum = 0
            }
        }

        // Zustandsmaschine
        switch aiState {
        case .falling:
            vy += CGFloat(980 * dt)
            x = min(max(36, x + vx * CGFloat(dt)), metrics.width - 36)
            let nextY = feetY + vy * CGFloat(dt)

            // Landung auf der Oberkante eines echten Mac-Fensters
            if vy > 0, let landingWin = realWindows.first(where: { win in
                win.frame.minY > metrics.menuBarBottomY + 24 &&
                x >= win.frame.minX + 22 && x <= win.frame.maxX - 22 &&
                feetY <= win.frame.minY + 14 && nextY >= win.frame.minY
            }) {
                feetY = landingWin.frame.minY
                vy = 0
                vx = 0
                let ratio = (x - landingWin.frame.minX) / max(1, landingWin.frame.width)
                aiState = .perched(windowID: landingWin.id, sitTimer: Double.random(in: 24...42), offsetRatio: min(max(0.12, ratio), 0.88))
                return
            }

            if nextY >= metrics.dockTopY {
                feetY = metrics.dockTopY
                vy = 0
                vx *= 0.4
                aiState = .idle
                stateTimer = Double.random(in: 3.0...6.0)
            } else {
                feetY = nextY
            }

        case .approachClimb(let winID):
            guard let win = realWindows.first(where: { $0.id == winID }) else {
                aiState = feetY < metrics.dockTopY - 8 ? .falling : .idle
                return
            }
            // Falls Fenster ganz oben an der Menüleiste klebt, nicht einklemmen
            guard win.frame.minY > metrics.menuBarBottomY + 24 else {
                aiState = feetY < metrics.dockTopY - 8 ? .falling : .idle
                return
            }
            let leftEdge = max(24, win.frame.minX - 6)
            let rightEdge = min(metrics.width - 24, win.frame.maxX + 6)
            let edgeX = abs(x - leftEdge) <= abs(x - rightEdge) ? leftEdge : rightEdge
            let diff = edgeX - x
            if abs(diff) <= 8 {
                x = edgeX
                facing = edgeX < win.frame.midX ? 1 : -1
                aiState = .climbing(windowID: winID)
            } else {
                facing = diff > 0 ? 1 : -1
                x += facing * CGFloat(145 * dt)
                walkPhase += CGFloat(dt * 9.5)
            }

        case .climbing(let winID):
            guard let win = realWindows.first(where: { $0.id == winID }) else {
                aiState = .falling
                return
            }
            let targetY = win.frame.minY
            if feetY > targetY + 4 {
                feetY = max(targetY, feetY - CGFloat(125 * dt))
            } else if feetY < targetY - 4 {
                // Falls Fenster nach unten geschoben wurde
                feetY = min(targetY, feetY + CGFloat(125 * dt))
            } else {
                feetY = targetY
                let landedOnLeft = x < win.frame.midX
                x = landedOnLeft ? (win.frame.minX + 42) : (win.frame.maxX - 42)
                let ratio = (x - win.frame.minX) / max(1, win.frame.width)
                aiState = .perched(windowID: winID, sitTimer: Double.random(in: 24...44), offsetRatio: min(max(0.12, ratio), 0.88))
                if speechTimer <= 0 {
                    say(DeskMiiCatalog.climbLines.randomElement() ?? "Geschafft! Gemütlich hier oben!")
                }
            }

        case .perched(let winID, var sitTimer, let offsetRatio):
            guard let win = realWindows.first(where: { $0.id == winID }) else {
                aiState = .falling
                vy = -50
                say("Whoa! Das Fenster ist weg!")
                return
            }
            // Bündig mit dem echten Mac-Fenster mitwandern, wenn der Nutzer es verschiebt!
            x = min(max(win.frame.minX + 28, win.frame.minX + win.frame.width * offsetRatio), win.frame.maxX - 28)
            feetY = win.frame.minY

            // Während des Tippens bleibt er ruhig sitzen und arbeitet mit
            if !isWorking {
                sitTimer -= dt
            }
            if sitTimer <= 0 {
                aiState = .falling
                vy = -90
            } else {
                aiState = .perched(windowID: winID, sitTimer: sitTimer, offsetRatio: offsetRatio)
            }

        case .chasingFood(let foodID):
            guard let idx = floorFoods.firstIndex(where: { $0.id == foodID }) else {
                aiState = .idle
                return
            }
            let diff = floorFoods[idx].x - x
            if abs(diff) < 28 {
                let eaten = floorFoods.remove(at: idx).food
                _ = store.feed(eaten)
                say("Mmh, \(eaten.name)! Richtig lecker!")
                aiState = .idle
            } else {
                facing = diff > 0 ? 1 : -1
                x += facing * CGFloat(145 * dt)
                walkPhase += CGFloat(dt * 10.0)
            }

        case .chasingBall:
            guard ball.active else {
                aiState = .idle
                return
            }
            let diff = ball.x - x
            if abs(diff) < 36 && abs(ball.y - (feetY - 30)) < 58 {
                ball.vy = -330
                ball.vx = (diff >= 0 ? 1 : -1) * 280
                store.state.needs.happiness = min(100, store.state.needs.happiness + 8)
                store.earnCoins(2)
                say("Treffer! (+2 $)")
            } else {
                facing = diff > 0 ? 1 : -1
                x += facing * CGFloat(165 * dt)
                walkPhase += CGFloat(dt * 11.0)
            }

        case .walking:
            if isWorking {
                aiState = .idle
                return
            }
            let diff = wanderTargetX - x
            if abs(diff) < 10 {
                aiState = .idle
                stateTimer = Double.random(in: 4.5...9.0)
            } else {
                facing = diff > 0 ? 1 : -1
                x += facing * CGFloat(92 * dt)
                walkPhase += CGFloat(dt * 7.5)
            }

        case .idle:
            if let firstFood = floorFoods.first {
                aiState = .chasingFood(foodID: firstFood.id)
                return
            }
            if ball.active {
                aiState = .chasingBall
                return
            }
            if isWorking {
                // Konsequent in der Arbeitsanimation bleiben, solange der Nutzer schreibt!
                return
            }

            stateTimer -= dt
            if stateTimer <= 0 {
                let roll = Double.random(in: 0...1)
                let climbable = realWindows.filter { $0.frame.minY > metrics.menuBarBottomY + 26 }
                if roll < 0.28, let win = climbable.first {
                    aiState = .approachClimb(windowID: win.id)
                } else {
                    wanderTargetX = CGFloat.random(in: 80...(max(85, metrics.width - 80)))
                    aiState = .walking
                }
                if Double.random(in: 0...1) < 0.40 && speechTimer <= 0 {
                    say(DeskMiiCatalog.idleLines.randomElement() ?? "Alles entspannt hier!")
                }
            }

        case .pickedUp:
            break
        }
    }

    private func findCoveringWindowOverBuddy() -> MacWindowInfo? {
        let buddyCenter = CGPoint(x: x, y: feetY - 58)
        let currentPerchedID: CGWindowID?
        let currentPerchedZ: Int
        if case .perched(let id, _, _) = aiState {
            currentPerchedID = id
            currentPerchedZ = realWindows.first(where: { $0.id == id })?.zOrder ?? Int.max
        } else {
            currentPerchedID = nil
            currentPerchedZ = Int.max
        }

        // Prüft, ob ein echtes Mac-Fenster (im Vordergrund) den Mii überdeckt
        return realWindows.first { win in
            if win.id == currentPerchedID { return false }
            if win.frame.minY <= metrics.menuBarBottomY + 24 { return false }
            if currentPerchedID != nil && win.zOrder > currentPerchedZ { return false }
            return win.frame.insetBy(dx: -8, dy: -8).contains(buddyCenter)
        }
    }

    public func makeRenderPose(store: DeskMiiStore) -> MiiRenderPose {
        var pose = MiiRenderPose()
        pose.x = x
        pose.feetY = feetY
        pose.scale = 1.0
        pose.facing = facing
        pose.walkPhase = walkPhase
        pose.time = elapsed
        pose.isSleeping = store.state.isSleeping
        pose.isWorking = isWorking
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
