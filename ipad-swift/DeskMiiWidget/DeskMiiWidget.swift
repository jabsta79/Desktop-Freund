import WidgetKit
import SwiftUI
import AppIntents

// MARK: - Timeline Entry

struct DeskMiiWidgetEntry: TimelineEntry {
    let date: Date
    let save: DeskMiiSaveData
}

// MARK: - Timeline Provider

struct DeskMiiTimelineProvider: TimelineProvider {
    func placeholder(in context: Context) -> DeskMiiWidgetEntry {
        DeskMiiWidgetEntry(date: Date(), save: DeskMiiSaveData())
    }

    func getSnapshot(in context: Context, completion: @escaping (DeskMiiWidgetEntry) -> Void) {
        let save = DeskMiiPersistence.load()
        completion(DeskMiiWidgetEntry(date: Date(), save: save))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<DeskMiiWidgetEntry>) -> Void) {
        let now = Date()
        let baseSave = DeskMiiPersistence.load()
        var entries: [DeskMiiWidgetEntry] = []

        // 4 Einträge im 15-Minuten-Takt, damit Bedürfnisse & visuelle Zustände auf dem Homescreen mitlaufen
        for step in 0..<4 {
            let entryDate = Calendar.current.date(byAdding: .minute, value: step * 15, to: now) ?? now
            var projected = baseSave
            if step > 0 {
                DeskMiiPersistence.applyElapsedTime(to: &projected, now: entryDate)
            }
            entries.append(DeskMiiWidgetEntry(date: entryDate, save: projected))
        }

        let nextRefresh = Calendar.current.date(byAdding: .minute, value: 60, to: now) ?? now
        completion(Timeline(entries: entries, policy: .after(nextRefresh)))
    }
}

// MARK: - Widget View (Small, Medium, Large & iPad ExtraLarge)

struct DeskMiiWidgetView: View {
    let entry: DeskMiiWidgetEntry
    @Environment(\.widgetFamily) private var family

    private var save: DeskMiiSaveData { entry.save }
    private var mood: MoodState { DeskMiiPersistence.computedMood(for: save) }

    var body: some View {
        Group {
            switch family {
            case .systemSmall:
                smallLayout
            case .systemMedium:
                mediumLayout
            case .systemLarge:
                largeLayout
            case .systemExtraLarge:
                extraLargeLayout
            @unknown default:
                mediumLayout
            }
        }
        .containerBackground(for: .widget) {
            LinearGradient(
                colors: save.darkMode
                    ? [Color(red: 0.08, green: 0.10, blue: 0.16), Color(red: 0.13, green: 0.17, blue: 0.26)]
                    : [Color(red: 0.88, green: 0.94, blue: 0.99), Color(red: 0.96, green: 0.98, blue: 1.0)],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
        }
    }

    // MARK: Small (Kompakter Mii + 2 Schnell-Buttons)

    private var smallLayout: some View {
        VStack(spacing: 4) {
            HStack {
                Text(save.profile.name)
                    .font(.system(size: 12, weight: .heavy, design: .rounded))
                    .lineLimit(1)
                Spacer()
                Text("\(save.progress.coins) $")
                    .font(.system(size: 11, weight: .bold, design: .rounded))
                    .foregroundStyle(.green)
            }

            miiAvatar(size: CGSize(width: 96, height: 102))

            HStack(spacing: 6) {
                Button(intent: FeedMiiIntent()) {
                    Image(systemName: "fork.knife")
                        .font(.system(size: 11, weight: .bold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 5)
                }
                .buttonStyle(.borderedProminent)
                .tint(.orange)

                Button(intent: PetMiiIntent()) {
                    Image(systemName: "heart.fill")
                        .font(.system(size: 11, weight: .bold))
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 5)
                }
                .buttonStyle(.borderedProminent)
                .tint(.pink)
            }
        }
    }

    // MARK: Medium (Mii links + 4 Statusbalken & 4 Interaktive Buttons rechts)

    private var mediumLayout: some View {
        HStack(spacing: 12) {
            VStack(spacing: 2) {
                miiAvatar(size: CGSize(width: 108, height: 124))
                Text(mood.germanLabel)
                    .font(.system(size: 10, weight: .bold, design: .rounded))
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }
            .frame(width: 108)

            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Text("\(save.profile.name) · Lv.\(save.progress.level)")
                        .font(.system(size: 13, weight: .heavy, design: .rounded))
                    Spacer()
                    Text("\(save.progress.coins) $")
                        .font(.system(size: 12, weight: .heavy, design: .rounded))
                        .foregroundStyle(.green)
                }

                VStack(spacing: 4) {
                    needRow("Hunger", value: save.needs.hunger)
                    needRow("Sauber", value: save.needs.hygiene)
                    needRow("Spaß", value: save.needs.happiness)
                    needRow("Energie", value: save.needs.energy)
                }

                HStack(spacing: 6) {
                    widgetActionButton(intent: FeedMiiIntent(), icon: "fork.knife", tint: .orange)
                    widgetActionButton(intent: WashMiiIntent(), icon: "drop.fill", tint: .cyan)
                    widgetActionButton(intent: PetMiiIntent(), icon: "heart.fill", tint: .pink)
                    widgetActionButton(intent: ToggleSleepMiiIntent(), icon: save.isSleeping ? "sun.max.fill" : "moon.fill", tint: .indigo)
                }
            }
        }
    }

    // MARK: Large (Große iPad-Bühne mit Sprechblase)

    private var largeLayout: some View {
        VStack(spacing: 10) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("\(save.profile.name) · Level \(save.progress.level)")
                        .font(.system(size: 16, weight: .heavy, design: .rounded))
                    Text(mood.germanLabel)
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundStyle(.secondary)
                }
                Spacer()
                Text("\(save.progress.coins) $")
                    .font(.system(size: 15, weight: .heavy, design: .rounded))
                    .foregroundStyle(.green)
                    .padding(.horizontal, 10)
                    .padding(.vertical, 5)
                    .background(Color.green.opacity(0.15), in: Capsule())
            }

            Text("„\(save.lastSpeech)“")
                .font(.system(size: 12, weight: .bold, design: .rounded))
                .lineLimit(2)
                .padding(.horizontal, 12)
                .padding(.vertical, 6)
                .background(Color.primary.opacity(0.08), in: RoundedRectangle(cornerRadius: 12, style: .continuous))

            miiAvatar(size: CGSize(width: 155, height: 150))

            HStack(spacing: 12) {
                VStack(spacing: 5) {
                    needRow("Hunger", value: save.needs.hunger)
                    needRow("Sauber", value: save.needs.hygiene)
                }
                VStack(spacing: 5) {
                    needRow("Spaß", value: save.needs.happiness)
                    needRow("Energie", value: save.needs.energy)
                }
            }

            HStack(spacing: 8) {
                widgetLabeledAction(intent: FeedMiiIntent(), title: "Essen", icon: "fork.knife", tint: .orange)
                widgetLabeledAction(intent: WashMiiIntent(), title: "Waschen", icon: "drop.fill", tint: .cyan)
                widgetLabeledAction(intent: PetMiiIntent(), title: "Streicheln", icon: "heart.fill", tint: .pink)
                widgetLabeledAction(intent: ToggleSleepMiiIntent(), title: save.isSleeping ? "Wecken" : "Schlaf", icon: "moon.fill", tint: .indigo)
            }
        }
    }

    // MARK: ExtraLarge (Exklusiv für den iPad-Homescreen!)

    private var extraLargeLayout: some View {
        HStack(spacing: 20) {
            VStack(spacing: 8) {
                Text("„\(save.lastSpeech)“")
                    .font(.system(size: 13, weight: .bold, design: .rounded))
                    .multilineTextAlignment(.center)
                    .padding(.horizontal, 14)
                    .padding(.vertical, 8)
                    .background(Color.primary.opacity(0.08), in: RoundedRectangle(cornerRadius: 14, style: .continuous))

                miiAvatar(size: CGSize(width: 195, height: 210))

                Capsule()
                    .fill(Color.primary.opacity(0.10))
                    .frame(width: 180, height: 10)
            }
            .frame(maxWidth: .infinity)

            VStack(alignment: .leading, spacing: 14) {
                HStack {
                    VStack(alignment: .leading, spacing: 3) {
                        Text(save.profile.name)
                            .font(.system(size: 22, weight: .heavy, design: .rounded))
                        Text("Level \(save.progress.level) · \(mood.germanLabel)")
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(.secondary)
                    }
                    Spacer()
                    Text("\(save.progress.coins) $")
                        .font(.system(size: 18, weight: .heavy, design: .rounded))
                        .foregroundStyle(.green)
                        .padding(.horizontal, 12)
                        .padding(.vertical, 6)
                        .background(Color.green.opacity(0.16), in: Capsule())
                }

                VStack(spacing: 9) {
                    needRow("Hunger", value: save.needs.hunger)
                    needRow("Sauberkeit", value: save.needs.hygiene)
                    needRow("Laune", value: save.needs.happiness)
                    needRow("Energie", value: save.needs.energy)
                }

                Spacer(minLength: 4)

                LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 10) {
                    widgetLabeledAction(intent: FeedMiiIntent(), title: "Füttern", icon: "fork.knife", tint: .orange)
                    widgetLabeledAction(intent: WashMiiIntent(), title: "Duschen", icon: "drop.fill", tint: .cyan)
                    widgetLabeledAction(intent: PetMiiIntent(), title: "Streicheln", icon: "heart.fill", tint: .pink)
                    widgetLabeledAction(intent: ToggleSleepMiiIntent(), title: save.isSleeping ? "Aufwecken" : "Schlafen", icon: "moon.fill", tint: .indigo)
                }
            }
            .frame(maxWidth: .infinity)
        }
        .padding(4)
    }

    // MARK: - Subviews

    private func miiAvatar(size: CGSize) -> some View {
        let img = DeskMiiRenderer.renderImage(
            profile: save.profile,
            needs: save.needs,
            isSleeping: save.isSleeping,
            size: size,
            scale: 2.0
        )
        return Image(uiImage: img)
            .resizable()
            .scaledToFit()
            .frame(width: size.width, height: size.height)
    }

    private func needRow(_ label: String, value: Double) -> some View {
        let color: Color = value >= 65 ? .green : (value >= 35 ? .orange : .red)
        return HStack(spacing: 6) {
            Text(label)
                .font(.system(size: 10, weight: .bold))
                .frame(width: 58, alignment: .leading)
            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule().fill(Color.primary.opacity(0.12))
                    Capsule().fill(color).frame(width: max(4, geo.size.width * CGFloat(value / 100.0)))
                }
            }
            .frame(height: 6)
            Text("\(Int(value))")
                .font(.system(size: 10, weight: .bold).monospacedDigit())
                .frame(width: 24, alignment: .trailing)
        }
    }

    private func widgetActionButton<I: AppIntent>(intent: I, icon: String, tint: Color) -> some View {
        Button(intent: intent) {
            Image(systemName: icon)
                .font(.system(size: 12, weight: .bold))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 6)
        }
        .buttonStyle(.borderedProminent)
        .tint(tint)
    }

    private func widgetLabeledAction<I: AppIntent>(intent: I, title: String, icon: String, tint: Color) -> some View {
        Button(intent: intent) {
            Label(title, systemImage: icon)
                .font(.system(size: 12, weight: .bold, design: .rounded))
                .frame(maxWidth: .infinity)
                .padding(.vertical, 7)
        }
        .buttonStyle(.borderedProminent)
        .tint(tint)
    }
}

// MARK: - Widget Bundle Entry Point

@main
struct DeskMiiWidgetBundle: WidgetBundle {
    var body: some Widget {
        DeskMiiHomeScreenWidget()
    }
}

struct DeskMiiHomeScreenWidget: Widget {
    let kind: String = "DeskMiiHomeScreenWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: DeskMiiTimelineProvider()) { entry in
            DeskMiiWidgetView(entry: entry)
        }
        .configurationDisplayName("DeskMii")
        .description("Dein interaktiver 3D-Mii direkt auf dem iPad-Homescreen.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .systemExtraLarge])
    }
}
