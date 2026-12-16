import SwiftUI

// MARK: - Kompaktes verschachteltes HUD (Standard: NUR die 4 Statusbalken + 1 Aufklapp-Button)

public struct FloatingHudView: View {
    @ObservedObject public var store: DeskMiiStore
    @ObservedObject public var engine: DeskMiiEngine
    public var onOpenFood: () -> Void
    public var onOpenStudio: () -> Void
    public var onOpenActions: () -> Void
    public var onResizeHud: (Bool) -> Void

    @State private var expanded: Bool = false

    public var body: some View {
        VStack(alignment: .trailing, spacing: 8) {
            HStack(spacing: 10) {
                miniNeedBar("Hunger", value: store.state.needs.hunger)
                miniNeedBar("Sauber", value: store.state.needs.hygiene)
                miniNeedBar("Spaß", value: store.state.needs.happiness)
                miniNeedBar("Energie", value: store.state.needs.energy)

                Divider().frame(height: 22)

                Button {
                    expanded.toggle()
                    onResizeHud(expanded)
                } label: {
                    HStack(spacing: 5) {
                        Text("\(store.state.progress.coins) $")
                            .font(.system(size: 11, weight: .bold, design: .rounded))
                        Image(systemName: expanded ? "chevron.up" : "chevron.down")
                            .font(.system(size: 10, weight: .bold))
                    }
                    .padding(.horizontal, 9)
                    .padding(.vertical, 5)
                    .background(Color.accentColor.opacity(0.18), in: Capsule())
                }
                .buttonStyle(.plain)
            }
            .padding(.horizontal, 12)
            .padding(.vertical, 8)
            .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 14, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 14, style: .continuous)
                    .stroke(Color.primary.opacity(0.14), lineWidth: 1)
            )
            .shadow(color: Color.black.opacity(0.18), radius: 8, y: 4)

            if expanded {
                VStack(alignment: .leading, spacing: 10) {
                    HStack {
                        Text("\(store.state.profile.name) · Lv. \(store.state.progress.level) · \(store.currentMood.germanLabel)")
                            .font(.system(size: 12, weight: .bold, design: .rounded))
                        Spacer()
                    }

                    HStack(spacing: 8) {
                        hudButton("Essen", icon: "fork.knife") { onOpenFood() }
                        hudButton("Mii-Kanal", icon: "paintbrush.fill") { onOpenStudio() }
                        hudButton("Aktionen", icon: "sparkles") { onOpenActions() }
                    }

                    HStack(spacing: 8) {
                        hudButton(engine.spongeMode ? "Schwamm: AN" : "Schwamm", icon: "bubbles.and.sparkles", active: engine.spongeMode) {
                            engine.spongeMode.toggle()
                        }
                        hudButton("Ball", icon: "basketball.fill") { engine.throwBall() }
                        hudButton(store.state.isSleeping ? "Wecken" : "Schlafen", icon: "moon.fill") {
                            store.toggleSleep()
                            engine.say(store.state.isSleeping ? "Gute Nacht… zZz" : "Wieder wach!")
                        }
                    }
                }
                .padding(12)
                .frame(width: 392)
                .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                .overlay(
                    RoundedRectangle(cornerRadius: 14, style: .continuous)
                        .stroke(Color.primary.opacity(0.14), lineWidth: 1)
                )
                .shadow(color: Color.black.opacity(0.18), radius: 10, y: 4)
            }
        }
        .padding(6)
    }

    private func miniNeedBar(_ title: String, value: Double) -> some View {
        let color: Color = value >= 65 ? .green : (value >= 35 ? .orange : .red)
        return VStack(alignment: .leading, spacing: 3) {
            HStack(spacing: 2) {
                Text(title).font(.system(size: 10, weight: .semibold))
                Spacer()
                Text("\(Int(value))").font(.system(size: 10, weight: .bold).monospacedDigit())
            }
            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule().fill(Color.primary.opacity(0.14))
                    Capsule().fill(color).frame(width: max(4, geo.size.width * CGFloat(value / 100.0)))
                }
            }
            .frame(height: 5)
        }
        .frame(width: 66)
    }

    private func hudButton(_ title: String, icon: String, active: Bool = false, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Label(title, systemImage: icon)
                .font(.system(size: 11, weight: .bold, design: .rounded))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 6)
                .padding(.horizontal, 6)
                .foregroundStyle(active ? Color.white : Color.primary)
                .background(
                    RoundedRectangle(cornerRadius: 8, style: .continuous)
                        .fill(active ? Color.cyan : Color.primary.opacity(0.08))
                )
        }
        .buttonStyle(.plain)
    }
}

// MARK: - Essen-Shop (Direkt essen ODER auf den Boden werfen!)

public struct FoodShopPanelView: View {
    @ObservedObject public var store: DeskMiiStore
    @ObservedObject public var engine: DeskMiiEngine
    public var onClose: () -> Void

    public var body: some View {
        VStack(spacing: 14) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("Essen-Shop · \(store.state.progress.coins) $")
                        .font(.system(size: 18, weight: .heavy, design: .rounded))
                    Text("Wähle, ob dein Mii direkt isst oder das Essen auf dem Desktop landet.")
                        .font(.system(size: 12))
                        .foregroundStyle(.secondary)
                }
                Spacer()
                Button("Schließen") { onClose() }
            }

            Toggle(isOn: $store.state.instantEat) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(store.state.instantEat ? "Direkt essen (sofort satt)" : "Auf den Desktop fallen lassen")
                        .font(.system(size: 13, weight: .bold))
                    Text(store.state.instantEat ? "Mii isst sofort beim Kaufen – kein Herunterfallen" : "Essen landet auf dem Dock und Mii läuft hin")
                        .font(.system(size: 11))
                        .foregroundStyle(.secondary)
                }
            }
            .toggleStyle(.switch)
            .padding(10)
            .background(Color.primary.opacity(0.05), in: RoundedRectangle(cornerRadius: 10))

            LazyVGrid(columns: [GridItem(.adaptive(minimum: 120), spacing: 10)], spacing: 10) {
                ForEach(DeskMiiCatalog.foods) { food in
                    let canAfford = store.state.progress.coins >= food.cost
                    Button {
                        guard canAfford else { return }
                        if store.state.instantEat {
                            if store.feed(food) {
                                engine.say("Mmh, \(food.name)! Direkt verputzt!")
                            }
                        } else {
                            store.state.progress.coins -= food.cost
                            store.persist()
                            engine.dropFoodOnFloor(food)
                        }
                        onClose()
                    } label: {
                        VStack(spacing: 5) {
                            Text(food.emoji).font(.system(size: 32))
                            Text(food.name).font(.system(size: 13, weight: .bold))
                            Text(food.cost == 0 ? "Gratis" : "\(food.cost) $")
                                .font(.system(size: 12, weight: .heavy))
                                .foregroundStyle(canAfford ? Color.green : Color.red)
                            Text("+\(Int(food.hungerGain)) Hunger")
                                .font(.system(size: 10))
                                .foregroundStyle(.secondary)
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 12)
                        .background(Color.primary.opacity(0.06), in: RoundedRectangle(cornerRadius: 12, style: .continuous))
                        .opacity(canAfford ? 1.0 : 0.45)
                    }
                    .buttonStyle(.plain)
                    .disabled(!canAfford)
                }
            }
        }
        .padding(18)
        .frame(width: 540)
    }
}

// MARK: - Großzügiges, übersichtliches Rechtsklick-Aktionsmenü

public struct SpaciousActionMenuView: View {
    @ObservedObject public var store: DeskMiiStore
    @ObservedObject public var engine: DeskMiiEngine
    public var onOpenFood: () -> Void
    public var onOpenStudio: () -> Void
    public var onClose: () -> Void

    public var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("\(store.state.profile.name) · Aktionsmenü")
                        .font(.system(size: 18, weight: .heavy, design: .rounded))
                    Text("Lv. \(store.state.progress.level) · \(store.state.progress.coins) $ · \(store.currentMood.germanLabel)")
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundStyle(.secondary)
                }
                Spacer()
                Button("Schließen") { onClose() }
            }

            // Große übersichtliche Kacheln in 2 Spalten
            LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)], spacing: 10) {
                actionTile("Essen kaufen", subtitle: "Direkt essen oder fallen lassen", icon: "fork.knife", tint: Color.orange) {
                    onClose()
                    onOpenFood()
                }
                actionTile("Wii Mii-Kanal", subtitle: "Gesicht, Haare, Baggy Jeans & Outfits", icon: "paintbrush.fill", tint: Color.green) {
                    onClose()
                    onOpenStudio()
                }
                actionTile("Streicheln", subtitle: "+14 Spaß & XP", icon: "heart.fill", tint: Color.pink) {
                    store.pet()
                    engine.say("Hehe, danke! (+XP)")
                    onClose()
                }
                actionTile("Schnell duschen", subtitle: "Sofort blitzsauber (+45)", icon: "drop.fill", tint: Color.cyan) {
                    store.wash(amount: 45)
                    engine.say("Ah, wieder blitzsauber!")
                    onClose()
                }
                actionTile(engine.spongeMode ? "Schwamm beenden" : "Schwamm-Modus", subtitle: "Selbst über den Mii rubbeln", icon: "bubbles.and.sparkles", tint: Color.blue) {
                    engine.spongeMode.toggle()
                    onClose()
                }
                actionTile("Ball werfen", subtitle: "Mii spielt auf deinem Desktop", icon: "basketball.fill", tint: Color.orange) {
                    engine.throwBall()
                    onClose()
                }
                actionTile("Auf Fenster klettern", subtitle: "Klettert auf dein vorderstes Mac-Fenster", icon: "arrow.up.to.line", tint: Color.indigo) {
                    engine.triggerClimbNearestWindow()
                    onClose()
                }
                actionTile("Runter aufs Dock", subtitle: "Springt zurück auf dein macOS-Dock", icon: "arrow.down.to.line", tint: Color.teal) {
                    engine.descendToDock()
                    onClose()
                }
                actionTile(store.state.isSleeping ? "Aufwecken" : "Schlafen legen", subtitle: "Lädt Energie wieder auf", icon: "moon.zzz.fill", tint: Color.purple) {
                    store.toggleSleep()
                    engine.say(store.state.isSleeping ? "Gute Nacht… zZz" : "Wieder wach und startklar!")
                    onClose()
                }
                actionTile(
                    engine.typingMonitor.hasAccessibilityPermission ? "Tipp-Erkennung: AN" : "Tipp-Erkennung aktivieren",
                    subtitle: engine.typingMonitor.hasAccessibilityPermission ? "Verdient 4 $ beim Tippen" : "Bedienungshilfen für Arbeitsanimation",
                    icon: "keyboard.fill",
                    tint: engine.typingMonitor.hasAccessibilityPermission ? Color.green : Color.gray
                ) {
                    engine.typingMonitor.requestAccessibilityPrompt()
                    onClose()
                }
            }
        }
        .padding(20)
        .frame(width: 520)
    }

    private func actionTile(_ title: String, subtitle: String, icon: String, tint: Color, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            HStack(spacing: 12) {
                Image(systemName: icon)
                    .font(.system(size: 18, weight: .bold))
                    .foregroundStyle(Color.white)
                    .frame(width: 38, height: 38)
                    .background(tint, in: RoundedRectangle(cornerRadius: 10, style: .continuous))

                VStack(alignment: .leading, spacing: 2) {
                    Text(title)
                        .font(.system(size: 13, weight: .bold, design: .rounded))
                        .foregroundStyle(Color.primary)
                    Text(subtitle)
                        .font(.system(size: 11))
                        .foregroundStyle(.secondary)
                        .lineLimit(2)
                }
                Spacer(minLength: 0)
            }
            .padding(11)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Color.primary.opacity(0.05), in: RoundedRectangle(cornerRadius: 12, style: .continuous))
            .overlay(
                RoundedRectangle(cornerRadius: 12, style: .continuous)
                    .stroke(Color.primary.opacity(0.08), lineWidth: 1)
            )
        }
        .buttonStyle(.plain)
    }
}
