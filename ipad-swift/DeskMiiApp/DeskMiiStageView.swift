import SwiftUI

// MARK: - Haupt-iPad-Stage (60 FPS Physik, Fenster-Klettern, Schwamm, Essen-Shop & Schweben via PiP)

public struct DeskMiiStageView: View {
    @ObservedObject public var store: DeskMiiStore
    @StateObject private var engine = DeskMiiEngine()
    @StateObject private var pip = DeskMiiPiPController()

    @State private var menuExpanded: Bool = false
    @State private var showActionSheet: Bool = false
    @State private var showFoodSheet: Bool = false
    @State private var showStudioSheet: Bool = false
    @State private var draggingWindowOrigins: [UUID: CGPoint] = [:]

    public init(store: DeskMiiStore) {
        self.store = store
    }

    public var body: some View {
        GeometryReader { geo in
            ZStack {
                // Hintergrund (Dark / Light Mode)
                stageBackground

                // Unsichtbarer PiP-Layer-Host (Pflicht für iPadOS Picture-in-Picture)
                PiPHostLayerView(displayLayer: pip.displayLayer)
                    .frame(width: 2, height: 2)
                    .opacity(0.01)
                    .allowsHitTesting(false)

                // Virtuelle iPadOS-Fenster zum Verschieben, Hochklettern & Schließen
                ForEach(engine.windows.sorted(by: { $0.zIndex < $1.zIndex })) { card in
                    windowCardView(card)
                }

                // 60-FPS Live Canvas (Mii, Essen auf dem Boden, Ball, Seifenblasen)
                Canvas { context, _ in
                    // Boden-Essen
                    for item in engine.floorFoods {
                        let pt = CGPoint(x: item.x, y: item.y)
                        context.draw(Text(item.food.emoji).font(.system(size: 28)), at: pt)
                    }

                    // Ball
                    if engine.ball.active {
                        let rect = CGRect(x: engine.ball.x - 14, y: engine.ball.y - 14, width: 28, height: 28)
                        context.fill(Path(ellipseIn: rect), with: .color(.orange))
                        context.stroke(Path(ellipseIn: rect), with: .color(.white.opacity(0.8)), lineWidth: 2)
                    }

                    // 3D Nintendo Mii
                    let _ = engine.elapsed
                    let pose = engine.makeRenderPose(store: store)
                    context.withCGContext { cg in
                        DeskMiiRenderer.drawBuddy(in: cg, profile: store.state.profile, pose: pose)
                    }

                    // Seifenblasen beim Schrubben
                    for b in engine.bubbles {
                        let rect = CGRect(x: b.x - b.radius, y: b.y - b.radius, width: b.radius * 2, height: b.radius * 2)
                        context.fill(Path(ellipseIn: rect), with: .color(Color.cyan.opacity(0.28 * b.life)))
                        context.stroke(Path(ellipseIn: rect), with: .color(Color.white.opacity(0.75 * b.life)), lineWidth: 1.5)
                    }
                }
                .allowsHitTesting(false)

                // Sprechblase über dem Mii
                if engine.speechTimer > 0 && !engine.speechText.isEmpty {
                    speechBubble
                        .position(
                            x: min(max(130, engine.x), geo.size.width - 130),
                            y: max(96, engine.feetY - 166)
                        )
                        .allowsHitTesting(false)
                }

                // Unsichtbare Touch-/Drag-/Kontextmenü-Hitbox exakt auf dem Mii
                miiInteractionHitbox

                // iPad-Dock am unteren Rand (Lauffläche des Mii)
                VStack {
                    Spacer()
                    ipadDockBar
                }

                // Kompaktes verschachteltes Status-HUD oben (nur 4 Statusbalken + Aufklapp-Menü)
                VStack {
                    topCompactHud
                    Spacer()
                }
            }
            .coordinateSpace(name: "deskmii_stage")
            .onAppear {
                pip.attach(store: store)
                engine.configureInitialStage(size: geo.size)
                engine.startLoop(store: store)
            }
            .onDisappear {
                engine.stopLoop()
            }
            .onChange(of: geo.size) { _, newSize in
                engine.configureInitialStage(size: newSize)
            }
        }
        .preferredColorScheme(store.state.darkMode ? .dark : .light)
        .sheet(isPresented: $showStudioSheet) {
            WiiMiiStudioView(store: store)
        }
        .sheet(isPresented: $showFoodSheet) {
            foodShopSheet
                .presentationDetents([.medium, .large])
        }
        .sheet(isPresented: $showActionSheet) {
            miiActionMenuSheet
                .presentationDetents([.medium])
        }
    }

    // MARK: - Background & Dock

    private var stageBackground: some View {
        LinearGradient(
            colors: store.state.darkMode
                ? [Color(red: 0.07, green: 0.09, blue: 0.14), Color(red: 0.11, green: 0.14, blue: 0.21)]
                : [Color(red: 0.87, green: 0.93, blue: 0.99), Color(red: 0.95, green: 0.97, blue: 1.0)],
            startPoint: .topLeading,
            endPoint: .bottomTrailing
        )
        .ignoresSafeArea()
    }

    private var ipadDockBar: some View {
        HStack(spacing: 16) {
            dockButton(icon: "plus.rectangle.on.rectangle", label: "Fenster") {
                let kinds: [ActivityKind] = [.mail, .video, .doc, .music]
                engine.addWindow(kind: kinds.randomElement() ?? .mail)
            }
            dockButton(icon: "fork.knife", label: "Essen") {
                showFoodSheet = true
            }
            dockButton(icon: "paintbrush.fill", label: "Mii-Kanal") {
                showStudioSheet = true
            }
            dockButton(icon: pip.isPiPActive ? "pip.exit" : "pip.enter", label: pip.isPiPActive ? "PiP aus" : "Schweben") {
                pip.togglePiP()
            }
            dockButton(icon: "ellipsis.circle.fill", label: "Aktionen") {
                showActionSheet = true
            }
        }
        .padding(.horizontal, 18)
        .padding(.vertical, 8)
        .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 22, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 22, style: .continuous)
                .stroke(Color.white.opacity(store.state.darkMode ? 0.16 : 0.65), lineWidth: 1)
        )
        .padding(.bottom, 10)
    }

    private func dockButton(icon: String, label: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            VStack(spacing: 3) {
                Image(systemName: icon)
                    .font(.system(size: 17, weight: .semibold))
                Text(label)
                    .font(.system(size: 10, weight: .bold, design: .rounded))
            }
            .frame(minWidth: 58)
            .padding(.vertical, 4)
        }
        .buttonStyle(.plain)
    }

    // MARK: - Nested Top Status Bar (Nur 4 Balken sichtbar + Aufklapp-Menü)

    private var topCompactHud: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack(spacing: 12) {
                HStack(spacing: 10) {
                    miniNeedBar("Hunger", value: store.state.needs.hunger)
                    miniNeedBar("Sauber", value: store.state.needs.hygiene)
                    miniNeedBar("Spaß", value: store.state.needs.happiness)
                    miniNeedBar("Energie", value: store.state.needs.energy)
                }

                Divider().frame(height: 22)

                Button {
                    withAnimation(.spring(response: 0.25, dampingFraction: 0.85)) {
                        menuExpanded.toggle()
                    }
                } label: {
                    HStack(spacing: 6) {
                        Text("\(store.state.profile.name) · \(store.state.progress.coins) $")
                            .font(.system(size: 12, weight: .bold, design: .rounded))
                        Image(systemName: menuExpanded ? "chevron.up" : "chevron.down")
                            .font(.system(size: 11, weight: .bold))
                    }
                    .padding(.horizontal, 10)
                    .padding(.vertical, 6)
                    .background(Color.accentColor.opacity(0.16), in: Capsule())
                }
                .buttonStyle(.plain)
            }
            .padding(.horizontal, 14)
            .padding(.vertical, 9)
            .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 16, style: .continuous)
                    .stroke(Color.white.opacity(store.state.darkMode ? 0.14 : 0.6), lineWidth: 1)
            )

            if menuExpanded {
                HStack(spacing: 10) {
                    Text("Lv. \(store.state.progress.level) · \(store.currentMood.germanLabel)")
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundStyle(.secondary)
                    Spacer()
                    Button(engine.spongeMode ? "Schwamm: AN" : "Schwamm") {
                        engine.spongeMode.toggle()
                    }
                    .buttonStyle(.bordered)
                    .tint(engine.spongeMode ? Color.cyan : Color.gray)

                    Button("Ball") { engine.throwBall() }
                        .buttonStyle(.bordered)

                    Button(store.state.isSleeping ? "Aufwecken" : "Schlafen") {
                        store.toggleSleep()
                    }
                    .buttonStyle(.bordered)

                    Button {
                        store.state.darkMode.toggle()
                        store.persist()
                    } label: {
                        Image(systemName: store.state.darkMode ? "sun.max.fill" : "moon.fill")
                    }
                    .buttonStyle(.bordered)
                }
                .font(.system(size: 12, weight: .bold))
                .padding(.horizontal, 14)
                .padding(.vertical, 10)
                .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                .transition(.move(edge: .top).combined(with: .opacity))
            }

            if let msg = pip.statusMessage {
                Text(msg)
                    .font(.caption)
                    .padding(8)
                    .background(.thinMaterial, in: RoundedRectangle(cornerRadius: 10))
            }
        }
        .padding(.horizontal, 16)
        .padding(.top, 10)
    }

    private func miniNeedBar(_ title: String, value: Double) -> some View {
        let color: Color = value >= 65 ? .green : (value >= 35 ? .orange : .red)
        return VStack(alignment: .leading, spacing: 3) {
            HStack {
                Text(title).font(.system(size: 10, weight: .semibold))
                Spacer()
                Text("\(Int(value))").font(.system(size: 10, weight: .bold).monospacedDigit())
            }
            GeometryReader { barGeo in
                ZStack(alignment: .leading) {
                    Capsule().fill(Color.primary.opacity(0.12))
                    Capsule().fill(color).frame(width: max(4, barGeo.size.width * CGFloat(value / 100.0)))
                }
            }
            .frame(height: 6)
        }
        .frame(width: 78)
    }

    // MARK: - Interactive Draggable iPad Window Card

    private func windowCardView(_ card: DeskWindowCard) -> some View {
        let accent = Color(uiColor: MiiColor.uiColor(hex: card.accentHex))
        return VStack(spacing: 0) {
            HStack(spacing: 8) {
                Circle().fill(Color.red.opacity(0.85)).frame(width: 11, height: 11)
                    .onTapGesture { engine.closeWindow(windowID: card.id) }
                Text(card.title)
                    .font(.system(size: 13, weight: .bold, design: .rounded))
                Spacer()
                Button {
                    engine.closeWindow(windowID: card.id)
                } label: {
                    Image(systemName: "xmark")
                        .font(.system(size: 11, weight: .bold))
                        .foregroundStyle(.secondary)
                }
                .buttonStyle(.plain)
            }
            .padding(.horizontal, 12)
            .padding(.vertical, 9)
            .background(accent.opacity(0.18))

            VStack(alignment: .leading, spacing: 8) {
                Text(card.subtitle)
                    .font(.system(size: 12, weight: .medium))
                    .foregroundStyle(.secondary)
                RoundedRectangle(cornerRadius: 8)
                    .fill(Color.primary.opacity(0.06))
                    .frame(maxHeight: .infinity)
                    .overlay {
                        Image(systemName: card.kind == .video ? "play.rectangle.fill" : (card.kind == .music ? "music.note" : "doc.text.fill"))
                            .font(.system(size: 30))
                            .foregroundStyle(accent.opacity(0.55))
                    }
            }
            .padding(12)
        }
        .frame(width: card.frame.width, height: card.frame.height)
        .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 16, style: .continuous))
        .overlay(
            RoundedRectangle(cornerRadius: 16, style: .continuous)
                .stroke(Color.white.opacity(store.state.darkMode ? 0.14 : 0.75), lineWidth: 1)
        )
        .shadow(color: .black.opacity(0.18), radius: 14, y: 8)
        .position(x: card.frame.midX, y: card.frame.midY)
        .gesture(
            DragGesture()
                .onChanged { value in
                    if draggingWindowOrigins[card.id] == nil {
                        draggingWindowOrigins[card.id] = card.frame.origin
                        engine.bringToFront(windowID: card.id)
                    }
                    if let startOrigin = draggingWindowOrigins[card.id] {
                        engine.moveWindow(windowID: card.id, by: value.translation, initialOrigin: startOrigin)
                    }
                }
                .onEnded { _ in
                    draggingWindowOrigins[card.id] = nil
                }
        )
    }

    // MARK: - Mii Hitbox (Tap, Drag/Throw, Sponge Scrub, Context Menu)

    private var miiInteractionHitbox: some View {
        Color.clear
            .contentShape(Rectangle())
            .frame(width: 96, height: 150)
            .position(x: engine.x, y: engine.feetY - 68)
            .onTapGesture {
                if engine.spongeMode {
                    store.wash(amount: 22)
                    engine.say("Schrubb schrubb! Blitzsauber!")
                } else {
                    store.pet()
                    engine.say("Hehe, danke! (+XP)")
                }
            }
            .gesture(
                DragGesture(minimumDistance: 6, coordinateSpace: .named("deskmii_stage"))
                    .onChanged { value in
                        if engine.spongeMode {
                            engine.scrubAt(point: value.location, store: store)
                        } else {
                            if case .pickedUp = engine.aiState {} else {
                                engine.beginDragBuddy()
                            }
                            engine.dragBuddy(to: value.location)
                        }
                    }
                    .onEnded { value in
                        if !engine.spongeMode {
                            engine.releaseBuddy(velocity: value.predictedEndTranslation)
                        }
                    }
            )
            .contextMenu {
                Button { showActionSheet = true } label: {
                    Label("Aktionen & Pflege", systemImage: "heart.fill")
                }
                Button { showFoodSheet = true } label: {
                    Label("Essen kaufen", systemImage: "fork.knife")
                }
                Button { showStudioSheet = true } label: {
                    Label("Wii Mii-Kanal (Anpassen)", systemImage: "paintbrush.fill")
                }
                Divider()
                Button { engine.triggerClimbNearestWindow() } label: {
                    Label("Fenster hochklettern", systemImage: "arrow.up.to.line")
                }
                Button { engine.descendToDock() } label: {
                    Label("Runter aufs Dock", systemImage: "arrow.down.to.line")
                }
                Button { pip.togglePiP() } label: {
                    Label(pip.isPiPActive ? "PiP beenden" : "Schweben über Homescreen (PiP)", systemImage: "pip.enter")
                }
                Divider()
                Button { store.toggleSleep() } label: {
                    Label(store.state.isSleeping ? "Aufwecken" : "Schlafen legen", systemImage: "moon.fill")
                }
            }
    }

    private var speechBubble: some View {
        Text(engine.speechText)
            .font(.system(size: 13, weight: .bold, design: .rounded))
            .padding(.horizontal, 14)
            .padding(.vertical, 8)
            .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 14, style: .continuous))
            .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(Color.primary.opacity(0.12), lineWidth: 1))
            .shadow(color: .black.opacity(0.12), radius: 6, y: 3)
    }

    // MARK: - Food Shop Sheet (Direkt essen ODER auf den Boden werfen!)

    private var foodShopSheet: some View {
        NavigationStack {
            VStack(spacing: 12) {
                HStack {
                    Toggle(isOn: $store.state.instantEat) {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(store.state.instantEat ? "Direkt essen (sofort satt)" : "Auf den Boden fallen lassen")
                                .font(.subheadline.bold())
                            Text(store.state.instantEat ? "Mii isst sofort beim Kaufen" : "Mii läuft zum Essen hin und verputzt es")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                    }
                    .tint(.green)
                }
                .padding(.horizontal)

                ScrollView {
                    LazyVGrid(columns: [GridItem(.adaptive(minimum: 145), spacing: 12)], spacing: 12) {
                        ForEach(DeskMiiCatalog.foods) { food in
                            let canAfford = store.state.progress.coins >= food.cost
                            Button {
                                guard canAfford else { return }
                                if store.state.instantEat {
                                    if store.feed(food) {
                                        engine.say("Mmh, \(food.name)! Direkt gegessen!")
                                    }
                                } else {
                                    store.state.progress.coins -= food.cost
                                    store.persist()
                                    engine.dropFoodOnFloor(food)
                                }
                                showFoodSheet = false
                            } label: {
                                VStack(spacing: 6) {
                                    Text(food.emoji).font(.system(size: 34))
                                    Text(food.name).font(.headline)
                                    Text(food.cost == 0 ? "Gratis" : "\(food.cost) $")
                                        .font(.caption.bold())
                                        .foregroundStyle(canAfford ? Color.green : Color.red)
                                    Text("+\(Int(food.hungerGain)) Hunger")
                                        .font(.caption2)
                                        .foregroundStyle(.secondary)
                                }
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 14)
                                .background(Color.primary.opacity(0.06), in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                                .opacity(canAfford ? 1.0 : 0.45)
                            }
                            .buttonStyle(.plain)
                            .disabled(!canAfford)
                        }
                    }
                    .padding()
                }
            }
            .navigationTitle("Essen-Shop · \(store.state.progress.coins) $")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Fertig") { showFoodSheet = false }
                }
            }
        }
    }

    // MARK: - Spacious Action Menu Sheet

    private var miiActionMenuSheet: some View {
        NavigationStack {
            List {
                Section("Pflege & Spiel") {
                    Button { store.pet(); engine.say("Hehe, danke!"); showActionSheet = false } label: {
                        Label("Streicheln (+Spaß)", systemImage: "heart.fill")
                    }
                    Button { store.wash(amount: 45); engine.say("Frisch geduscht!"); showActionSheet = false } label: {
                        Label("Schnell duschen (+Hygiene)", systemImage: "drop.fill")
                    }
                    Button { engine.spongeMode.toggle(); showActionSheet = false } label: {
                        Label(engine.spongeMode ? "Schwamm-Modus ausschalten" : "Schwamm-Modus aktivieren", systemImage: "sparkles")
                    }
                    Button { engine.throwBall(); showActionSheet = false } label: {
                        Label("Ball werfen", systemImage: "basketball.fill")
                    }
                    Button { store.toggleSleep(); showActionSheet = false } label: {
                        Label(store.state.isSleeping ? "Aufwecken" : "Schlafen legen", systemImage: "moon.zzz.fill")
                    }
                }

                Section("Fenster & Schweben") {
                    Button { engine.triggerClimbNearestWindow(); showActionSheet = false } label: {
                        Label("Auf Fenster klettern", systemImage: "arrow.up.to.line")
                    }
                    Button { engine.descendToDock(); showActionSheet = false } label: {
                        Label("Runter aufs Dock", systemImage: "arrow.down.to.line")
                    }
                    Button { pip.togglePiP(); showActionSheet = false } label: {
                        Label(pip.isPiPActive ? "Schweben (PiP) beenden" : "Schwebend über Homescreen (PiP)", systemImage: "pip.enter")
                    }
                }

                Section("Anpassen") {
                    Button {
                        showActionSheet = false
                        Task { @MainActor in
                            try? await Task.sleep(nanoseconds: 250_000_000)
                            showStudioSheet = true
                        }
                    } label: {
                        Label("Wii Mii-Kanal öffnen", systemImage: "paintbrush.fill")
                    }
                }
            }
            .navigationTitle("\(store.state.profile.name) · Aktionen")
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Schließen") { showActionSheet = false }
                }
            }
        }
    }
}
