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

public enum ClimbSide: Sendable {
    case left
    case right
}

public enum BuddyAIState: Sendable {
    case idle
    case walking
    case approachClimbOnFloor(windowID: CGWindowID, side: ClimbSide)
    case jumpToClimb(windowID: CGWindowID, side: ClimbSide)
    case approachClimbFromRoof(fromWindowID: CGWindowID, toWindowID: CGWindowID, side: ClimbSide)
    case approachScreenWall(side: ClimbSide)
    case climbing(windowID: CGWindowID, side: ClimbSide, dir: CGFloat, lastWinX: CGFloat, lastWinY: CGFloat)
    case climbingScreenWall(side: ClimbSide, dir: CGFloat, targetY: CGFloat, holdTimer: Double)
    case mantling(windowID: CGWindowID, side: ClimbSide, progress: CGFloat)
    case perched(windowID: CGWindowID, sitTimer: Double, offsetRatio: CGFloat)
    case falling(chainedClimbWindowID: CGWindowID?, chainedClimbSide: ClimbSide?)
    case chasingFood(foodID: UUID)
    case chasingBall
    case pickedUp
}

// MARK: - Real macOS Desktop Physics & Priority-1 Window-Climbing Movement Engine

@MainActor
public final class DeskMiiEngine: ObservableObject {
    @Published public var x: CGFloat = 420
    @Published public var feetY: CGFloat = 760
    @Published public var vx: CGFloat = 0
    @Published public var vy: CGFloat = 0
    @Published public var facing: CGFloat = 1
    @Published public var walkPhase: CGFloat = 0
    @Published public var aiState: BuddyAIState = .idle
    @Published public var speechText: String = "Servus! Ich wohn etz fei direkt auf deim MacBook!"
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
    private var overlapWinID: CGWindowID? = nil
    private var ignoredDropWindowID: CGWindowID? = nil
    private var ignoredDropTimer: Double = 0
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
            switch aiState {
            case .perched, .climbing, .climbingScreenWall, .mantling:
                break
            default:
                if feetY > metrics.dockTopY {
                    feetY = metrics.dockTopY
                }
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
        guard let target = realWindows.first(where: { isClimbable($0) }) else {
            let side: ClimbSide = x <= metrics.width * 0.5 ? .left : .right
            aiState = .approachScreenWall(side: side)
            say("Etzala geht's nauf an Bildschirmrand!")
            return
        }
        let side = chooseBestSide(for: target)
        if case .perched(let fromID, _, _) = aiState, fromID != target.id {
            aiState = .approachClimbFromRoof(fromWindowID: fromID, toWindowID: target.id, side: side)
        } else {
            aiState = .approachClimbOnFloor(windowID: target.id, side: side)
        }
        say("Etz geht's nauf auf \(target.ownerName)!")
    }

    public func descendToDock() {
        if case .climbingScreenWall(let side, _, _, _) = aiState {
            aiState = .climbingScreenWall(side: side, dir: 1, targetY: metrics.dockTopY, holdTimer: 0)
            say("Ich kletter wieder nunder!")
            return
        }
        if case .perched(let winID, _, _) = aiState,
           let win = realWindows.first(where: { $0.id == winID }) {
            let side = chooseBestSide(for: win)
            x = edgeX(for: win, side: side)
            feetY = win.frame.minY + 8
            facing = side == .left ? 1 : -1
            aiState = .climbing(windowID: winID, side: side, dir: 1, lastWinX: win.frame.minX, lastWinY: win.frame.minY)
            say("Ich kletter nunder!")
            return
        }
        if feetY < metrics.dockTopY - 8 {
            aiState = .falling(chainedClimbWindowID: nil, chainedClimbSide: nil)
            vy = -75
            say("Nunder aufs Dock!")
        }
    }

    public func dropFoodOnFloor(_ food: FoodItem) {
        let dropX = min(max(70, x + (facing * 110)), metrics.width - 70)
        floorFoods.append(FloorFoodItem(food: food, x: dropX, y: max(metrics.menuBarBottomY + 40, feetY - 140), vy: 0))
        say("Oha, \(food.name)! Des hol ich mer gleich!")
    }

    public func throwBall() {
        ball = ToyBallState(
            active: true,
            x: x,
            y: max(metrics.menuBarBottomY + 50, feetY - 120),
            vx: (Bool.random() ? 1 : -1) * 320,
            vy: -340
        )
        say("A Ball! Ich fang ne!")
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
            say("Blubb blubb! Wieder blitzsauber, basst scho!")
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
        // 1) Direkt auf eine Fenster-Seitenkante gesetzt -> sofort festhalten & klettern!
        for win in realWindows where isClimbable(win) {
            if feetY >= win.frame.minY + 8 && feetY <= min(metrics.dockTopY, win.frame.maxY + 16) {
                let lx = edgeX(for: win, side: .left)
                let rx = edgeX(for: win, side: .right)
                let nearLeft = win.frame.minX >= 14 && abs(x - lx) <= 34
                let nearRight = win.frame.maxX <= metrics.width - 14 && abs(x - rx) <= 34
                if nearLeft || nearRight {
                    let side: ClimbSide = (nearLeft && (!nearRight || abs(x - lx) <= abs(x - rx))) ? .left : .right
                    x = side == .left ? lx : rx
                    feetY = min(min(metrics.dockTopY, win.frame.maxY), max(win.frame.minY + 6, feetY))
                    facing = side == .left ? 1 : -1
                    vx = 0
                    vy = 0
                    aiState = .climbing(windowID: win.id, side: side, dir: -1, lastWinX: win.frame.minX, lastWinY: win.frame.minY)
                    say("Hob die Kantn!")
                    return
                }
            }
        }
        // 2) Direkt an den linken/rechten Bildschirmrand gesetzt -> sofort festhalten!
        if feetY < metrics.dockTopY - 18 && (x <= 48 || x >= metrics.width - 48) {
            let side: ClimbSide = x <= 48 ? .left : .right
            x = side == .left ? 16 : metrics.width - 16
            facing = side == .left ? -1 : 1
            vx = 0
            vy = 0
            let targetY = max(metrics.menuBarBottomY + 86, min(feetY - 110, metrics.dockTopY - 120))
            aiState = .climbingScreenWall(side: side, dir: -1, targetY: targetY, holdTimer: 0.12)
            say("Gscheit festghaldn am Rand!")
            return
        }
        vx = max(-520, min(520, dragVelocity.dx))
        vy = max(-520, min(220, dragVelocity.dy))
        aiState = .falling(chainedClimbWindowID: nil, chainedClimbSide: nil)
    }

    public func buddyHitRect() -> CGRect {
        CGRect(x: x - 54, y: feetY - 142, width: 108, height: 152)
    }

    // MARK: - Climbing Geometry Helpers

    private func isClimbable(_ win: MacWindowInfo) -> Bool {
        guard win.frame.minY > metrics.menuBarBottomY + 26 else { return false }
        guard win.frame.minY < metrics.dockTopY - 40 else { return false }
        let leftOk = win.frame.minX >= 16
        let rightOk = win.frame.maxX <= metrics.width - 16
        return leftOk || rightOk
    }

    private func edgeX(for win: MacWindowInfo, side: ClimbSide) -> CGFloat {
        side == .left ? max(14, win.frame.minX - 10) : min(metrics.width - 14, win.frame.maxX + 10)
    }

    private func chooseBestSide(for win: MacWindowInfo, fromRoof: MacWindowInfo? = nil) -> ClimbSide {
        let leftOk = win.frame.minX >= 16
        let rightOk = win.frame.maxX <= metrics.width - 16
        let lx = edgeX(for: win, side: .left)
        let rx = edgeX(for: win, side: .right)

        if let roof = fromRoof {
            let leftReach = leftOk && lx >= roof.frame.minX - 85 && lx <= roof.frame.maxX + 85
            let rightReach = rightOk && rx >= roof.frame.minX - 85 && rx <= roof.frame.maxX + 85
            if leftReach && !rightReach { return .left }
            if rightReach && !leftReach { return .right }
        }
        if leftOk && !rightOk { return .left }
        if rightOk && !leftOk { return .right }
        return abs(x - lx) <= abs(x - rx) ? .left : .right
    }

    // MARK: - 60-FPS Simulation Step

    public func step(now: Date, store: DeskMiiStore) {
        let dt = min(0.05, max(0.001, now.timeIntervalSince(lastFrameDate)))
        lastFrameDate = now
        elapsed += dt

        isBlinking = sin(elapsed * 0.9) > 0.985
        if speechTimer > 0 { speechTimer = max(0, speechTimer - dt) }
        if ignoredDropTimer > 0 {
            ignoredDropTimer = max(0, ignoredDropTimer - dt)
            if ignoredDropTimer <= 0 { ignoredDropWindowID = nil }
        }

        // Echte macOS-Fenster regelmäßig aktualisieren (~10 Hz für flüssiges Klettern)
        windowPollAccum += dt
        if windowPollAccum >= 0.10 {
            windowPollAccum = 0
            realWindows = MacWindowTracker.fetchVisibleWindows(metrics: metrics)
        }

        // Konsistente Arbeitsanimation NUR wenn wirklich aktiv getippt wird & nicht am Klettern
        let currentlyClimbing: Bool
        switch aiState {
        case .approachClimbOnFloor, .jumpToClimb, .approachClimbFromRoof, .approachScreenWall, .climbing, .climbingScreenWall, .mantling:
            currentlyClimbing = true
        default:
            currentlyClimbing = false
        }
        let typingNow = !store.state.isSleeping && !currentlyClimbing && typingMonitor.isActivelyTyping(now: now)
        isWorking = typingNow

        // Bedürfnisse & Coins (4$ pro aktivem Work-Tick, 1$ alle 15 Sek. im Idle)
        store.tickRealtime(dt: dt)
        idleCoinAccum += dt
        if idleCoinAccum >= 15.0 {
            idleCoinAccum = 0
            store.earnCoins(1)
        }
        if typingNow {
            workCoinAccum += dt
            if workCoinAccum >= 7.0 {
                workCoinAccum = 0
                store.earnCoins(4)
                if speechTimer <= 0 && Double.random(in: 0...1) < 0.45 {
                    say(DeskMiiCatalog.workLines.randomElement() ?? "Fleißig dabei, basst scho! (+4 $)")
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
                aiState = .falling(chainedClimbWindowID: nil, chainedClimbSide: nil)
            } else {
                aiState = .idle
                vx = 0
            }
            return
        }
        if case .pickedUp = aiState { return }

        // PRIORITÄT 1: Überdeckendes echtes Mac-Fenster sofort erkennen & Klettern priorisieren!
        switch aiState {
        case .approachClimbOnFloor, .jumpToClimb, .approachClimbFromRoof, .approachScreenWall, .climbing, .climbingScreenWall, .mantling, .falling:
            overlapAccum = 0
            overlapWinID = nil
        default:
            if let coveringWindow = findCoveringWindowOverBuddy() {
                if overlapWinID == coveringWindow.id {
                    overlapAccum += dt
                } else {
                    overlapWinID = coveringWindow.id
                    overlapAccum = 0
                }
                if overlapAccum >= 0.35 {
                    overlapAccum = 0
                    overlapWinID = nil
                    if case .perched(let fromID, _, _) = aiState,
                       let fromWin = realWindows.first(where: { $0.id == fromID }) {
                        let side = chooseBestSide(for: coveringWindow, fromRoof: fromWin)
                        aiState = .approachClimbFromRoof(fromWindowID: fromID, toWindowID: coveringWindow.id, side: side)
                    } else {
                        let side = chooseBestSide(for: coveringWindow)
                        aiState = .approachClimbOnFloor(windowID: coveringWindow.id, side: side)
                    }
                    if speechTimer <= 0 {
                        say("Oha, \(coveringWindow.ownerName)! Ich kletter gleich nauf!")
                    }
                }
            } else {
                overlapAccum = 0
                overlapWinID = nil
            }
        }

        // Zustandsmaschine (Logik & Bewegung zuerst — ZERO Teleports!)
        switch aiState {
        case .falling(let chainedID, let chainedSide):
            vy += CGFloat(1180 * dt)
            x = min(max(36, x + vx * CGFloat(dt)), metrics.width - 36)
            let nextY = feetY + vy * CGFloat(dt)

            // Landung auf einem darunter liegenden echten Mac-Fenster
            if vy > 0, let landingWin = realWindows.first(where: { win in
                win.id != ignoredDropWindowID &&
                isClimbable(win) &&
                x >= win.frame.minX + 20 && x <= win.frame.maxX - 20 &&
                feetY <= win.frame.minY + 14 && nextY >= win.frame.minY
            }) {
                feetY = landingWin.frame.minY
                vy = 0
                vx = 0
                if let cid = chainedID, cid != landingWin.id, let cside = chainedSide {
                    aiState = .approachClimbFromRoof(fromWindowID: landingWin.id, toWindowID: cid, side: cside)
                } else {
                    let ratio = (x - landingWin.frame.minX) / max(1, landingWin.frame.width)
                    aiState = .perched(windowID: landingWin.id, sitTimer: Double.random(in: 24...42), offsetRatio: min(max(0.12, ratio), 0.88))
                }
                return
            }

            if nextY >= metrics.dockTopY {
                feetY = metrics.dockTopY
                vy = 0
                vx = 0
                if let cid = chainedID, let cside = chainedSide {
                    aiState = .approachClimbOnFloor(windowID: cid, side: cside)
                } else {
                    aiState = .idle
                    stateTimer = Double.random(in: 3.0...6.0)
                }
            } else {
                feetY = nextY
            }

        case .approachClimbOnFloor(let winID, let side):
            guard let win = realWindows.first(where: { $0.id == winID && isClimbable($0) }) else {
                aiState = feetY < metrics.dockTopY - 8 ? .falling(chainedClimbWindowID: nil, chainedClimbSide: nil) : .idle
                return
            }
            let targetEdgeX = edgeX(for: win, side: side)
            let diff = targetEdgeX - x
            if abs(diff) <= 10 {
                x = targetEdgeX
                facing = side == .left ? 1 : -1
                let heightGap = feetY - win.frame.maxY
                if heightGap > 24 {
                    // Realistischer physikalischer Sprung hoch an die Seitenkante (KEIN Teleport!)
                    let jumpSpeed = min(1020, max(300, sqrt(2 * 1180 * (heightGap + 34))))
                    vy = -jumpSpeed
                    vx = 0
                    aiState = .jumpToClimb(windowID: winID, side: side)
                } else {
                    feetY = min(metrics.dockTopY, win.frame.maxY)
                    aiState = .climbing(windowID: winID, side: side, dir: -1, lastWinX: win.frame.minX, lastWinY: win.frame.minY)
                }
            } else {
                facing = diff > 0 ? 1 : -1
                x += facing * CGFloat(145 * dt)
                walkPhase += CGFloat(dt * 10.0)
            }

        case .approachScreenWall(let side):
            let wallX: CGFloat = side == .left ? 16 : metrics.width - 16
            let diff = wallX - x
            if abs(diff) <= 12 {
                x = wallX
                facing = side == .left ? -1 : 1
                let targetY = max(metrics.menuBarBottomY + 86, CGFloat.random(in: (metrics.menuBarBottomY + 95)...max(metrics.menuBarBottomY + 140, metrics.dockTopY * 0.45)))
                aiState = .climbingScreenWall(side: side, dir: -1, targetY: targetY, holdTimer: 0.1)
            } else {
                facing = diff > 0 ? 1 : -1
                x += facing * CGFloat(145 * dt)
                walkPhase += CGFloat(dt * 10.0)
            }

        case .climbingScreenWall(let side, let dir, let targetY, var holdTimer):
            let isLeft = side == .left
            x = isLeft ? 16 : metrics.width - 16
            facing = isLeft ? -1 : 1
            if holdTimer > 0 {
                holdTimer -= dt
                if holdTimer <= 0 {
                    if dir < 0 {
                        aiState = .climbingScreenWall(side: side, dir: 1, targetY: metrics.dockTopY, holdTimer: 0)
                    } else {
                        aiState = .climbingScreenWall(side: side, dir: dir, targetY: targetY, holdTimer: 0)
                    }
                } else {
                    aiState = .climbingScreenWall(side: side, dir: dir, targetY: targetY, holdTimer: holdTimer)
                }
            } else {
                let pullFactor = 0.56 + 0.44 * max(0, sin(elapsed * 7.5))
                let speed: CGFloat = dir < 0 ? 102 : 114
                feetY += dir * CGFloat(speed * pullFactor * dt)
                if dir < 0 && feetY <= targetY {
                    feetY = targetY
                    aiState = .climbingScreenWall(side: side, dir: -1, targetY: targetY, holdTimer: Double.random(in: 1.5...2.8))
                } else if dir > 0 && feetY >= metrics.dockTopY - 4 {
                    feetY = metrics.dockTopY
                    x = isLeft ? 36 : metrics.width - 36
                    facing = isLeft ? 1 : -1
                    aiState = .idle
                    stateTimer = Double.random(in: 3.0...5.5)
                }
            }

        case .jumpToClimb(let winID, let side):
            guard let win = realWindows.first(where: { $0.id == winID && isClimbable($0) }) else {
                aiState = .falling(chainedClimbWindowID: nil, chainedClimbSide: nil)
                return
            }
            vy += CGFloat(1180 * dt)
            x += vx * CGFloat(dt)
            feetY += vy * CGFloat(dt)

            let targetEdgeX = edgeX(for: win, side: side)
            let dxEdge = targetEdgeX - x
            x += max(-200 * CGFloat(dt), min(200 * CGFloat(dt), dxEdge))
            facing = side == .left ? 1 : -1

            // In der Luft direkt an die Fensterkante greifen sobald auf Höhe des Fensters!
            if abs(targetEdgeX - x) <= 18 && feetY <= win.frame.maxY + 10 && feetY >= win.frame.minY - 6 {
                x = targetEdgeX
                feetY = max(win.frame.minY + 4, min(win.frame.maxY, feetY))
                vx = 0
                vy = 0
                aiState = .climbing(windowID: winID, side: side, dir: -1, lastWinX: win.frame.minX, lastWinY: win.frame.minY)
            } else if feetY >= metrics.dockTopY {
                feetY = metrics.dockTopY
                vx = 0
                vy = 0
                aiState = .idle
                stateTimer = 2.0
            }

        case .approachClimbFromRoof(let fromID, let toID, let side):
            guard let fromWin = realWindows.first(where: { $0.id == fromID }) else {
                aiState = .falling(chainedClimbWindowID: toID, chainedClimbSide: side)
                return
            }
            guard let toWin = realWindows.first(where: { $0.id == toID && isClimbable($0) }) else {
                let ratio = (x - fromWin.frame.minX) / max(1, fromWin.frame.width)
                aiState = .perched(windowID: fromID, sitTimer: 18, offsetRatio: min(max(0.12, ratio), 0.88))
                return
            }

            feetY = fromWin.frame.minY
            let targetEdgeX = edgeX(for: toWin, side: side)
            let walkGoalX = min(max(fromWin.frame.minX - 8, targetEdgeX), fromWin.frame.maxX + 8)
            let distToEdge = targetEdgeX - x
            let distToGoal = walkGoalX - x

            if abs(distToEdge) <= 14 {
                x = targetEdgeX
                facing = side == .left ? 1 : -1
                aiState = .climbing(windowID: toID, side: side, dir: -1, lastWinX: toWin.frame.minX, lastWinY: toWin.frame.minY)
            } else if abs(distToGoal) <= 6 {
                let dir: CGFloat = distToEdge >= 0 ? 1 : -1
                facing = dir
                if abs(distToEdge) <= 95 {
                    vy = -240
                    vx = dir * min(240, max(130, abs(distToEdge) * 3.0))
                    aiState = .jumpToClimb(windowID: toID, side: side)
                } else {
                    ignoredDropWindowID = fromID
                    ignoredDropTimer = 1.6
                    vy = -150
                    vx = dir * 135
                    aiState = .falling(chainedClimbWindowID: toID, chainedClimbSide: side)
                }
            } else {
                facing = distToGoal > 0 ? 1 : -1
                x += facing * CGFloat(130 * dt)
                walkPhase += CGFloat(dt * 10.0)
            }

        case .climbing(let winID, let side, let dir, let lastWinX, let lastWinY):
            guard let win = realWindows.first(where: { $0.id == winID && isClimbable($0) }) else {
                aiState = .falling(chainedClimbWindowID: nil, chainedClimbSide: nil)
                return
            }
            let dwx = win.frame.minX - lastWinX
            let dwy = win.frame.minY - lastWinY
            if hypot(dwx, dwy) > 62 {
                vx = max(-240, min(240, dwx * 5.0))
                vy = -40
                aiState = .falling(chainedClimbWindowID: nil, chainedClimbSide: nil)
                say("Allmächd, ich rutsch ab!")
                return
            }

            let targetEdgeX = edgeX(for: win, side: side)
            x = targetEdgeX
            facing = side == .left ? 1 : -1
            let winBottom = min(metrics.dockTopY, win.frame.maxY)
            feetY = min(winBottom, max(win.frame.minY, feetY + dwy))
            let pullFactor = 0.56 + 0.44 * max(0, sin(elapsed * 7.8))
            let baseSpeed: CGFloat = dir < 0 ? 108 : 118
            let climbStep = CGFloat(baseSpeed * pullFactor * dt)

            if dir < 0 {
                feetY = max(win.frame.minY, feetY - climbStep)
                if feetY <= win.frame.minY + 4 {
                    feetY = win.frame.minY + 4
                    aiState = .mantling(windowID: winID, side: side, progress: 0.01)
                } else {
                    aiState = .climbing(windowID: winID, side: side, dir: -1, lastWinX: win.frame.minX, lastWinY: win.frame.minY)
                }
            } else {
                feetY = min(winBottom, feetY + climbStep)
                if feetY >= winBottom - 3 {
                    ignoredDropWindowID = winID
                    ignoredDropTimer = 2.0
                    let outDir: CGFloat = side == .left ? -1 : 1
                    if winBottom >= metrics.dockTopY - 12 {
                        feetY = metrics.dockTopY
                        x = min(max(36, targetEdgeX + outDir * 14), metrics.width - 36)
                        facing = outDir
                        aiState = .idle
                        stateTimer = 3.2
                    } else {
                        vx = outDir * 80
                        vy = -85
                        aiState = .falling(chainedClimbWindowID: nil, chainedClimbSide: nil)
                    }
                } else {
                    aiState = .climbing(windowID: winID, side: side, dir: 1, lastWinX: win.frame.minX, lastWinY: win.frame.minY)
                }
            }

        case .mantling(let winID, let side, let progress):
            guard let win = realWindows.first(where: { $0.id == winID }) else {
                aiState = .falling(chainedClimbWindowID: nil, chainedClimbSide: nil)
                return
            }
            let nextProgress = min(1.0, progress + CGFloat(dt / 0.22))
            let ease = nextProgress * (2.0 - nextProgress)
            let arcLift = sin(nextProgress * CGFloat.pi) * 14.0
            let startX = edgeX(for: win, side: side)
            let endX = side == .left ? (win.frame.minX + 34) : (win.frame.maxX - 34)

            x = startX + (endX - startX) * ease
            feetY = win.frame.minY + 4.0 * (1.0 - ease) - arcLift
            facing = side == .left ? 1 : -1

            if nextProgress >= 1.0 {
                x = endX
                feetY = win.frame.minY
                let ratio = (x - win.frame.minX) / max(1, win.frame.width)
                aiState = .perched(windowID: winID, sitTimer: Double.random(in: 24...44), offsetRatio: min(max(0.12, ratio), 0.88))
                if speechTimer <= 0 {
                    say(DeskMiiCatalog.climbLines.randomElement() ?? "Gschafft! Richtig gemütlich do droben!")
                }
            } else {
                aiState = .mantling(windowID: winID, side: side, progress: nextProgress)
            }

        case .perched(let winID, var sitTimer, let offsetRatio):
            guard let win = realWindows.first(where: { $0.id == winID }) else {
                aiState = .falling(chainedClimbWindowID: nil, chainedClimbSide: nil)
                vy = -50
                say("Allmächd! Des Fensterla is weg!")
                return
            }
            x = min(max(win.frame.minX + 28, win.frame.minX + win.frame.width * offsetRatio), win.frame.maxX - 28)
            feetY = win.frame.minY

            if !isWorking {
                sitTimer -= dt
            }
            if sitTimer <= 0 {
                ignoredDropWindowID = winID
                ignoredDropTimer = 2.0
                aiState = .falling(chainedClimbWindowID: nil, chainedClimbSide: nil)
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
                say("Mmh, \(eaten.name)! Fei richtig guad!")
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
                say("Sauber droffn! (+2 $)")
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
                return
            }

            stateTimer -= dt
            if stateTimer <= 0 {
                let roll = Double.random(in: 0...1)
                let climbable = realWindows.filter { isClimbable($0) }
                if roll < 0.28, let win = climbable.first {
                    aiState = .approachClimbOnFloor(windowID: win.id, side: chooseBestSide(for: win))
                } else {
                    wanderTargetX = CGFloat.random(in: 80...(max(85, metrics.width - 80)))
                    aiState = .walking
                }
                if Double.random(in: 0...1) < 0.40 && speechTimer <= 0 {
                    say(DeskMiiCatalog.idleLines.randomElement() ?? "Alles schee entspannt do, basst scho!")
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

        return realWindows.first { win in
            if win.id == currentPerchedID || win.id == ignoredDropWindowID { return false }
            if !isClimbable(win) { return false }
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
        case .walking, .approachClimbOnFloor, .approachClimbFromRoof, .approachScreenWall, .chasingFood, .chasingBall:
            pose.speedRatio = 1.0
        case .climbing, .climbingScreenWall, .mantling:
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
