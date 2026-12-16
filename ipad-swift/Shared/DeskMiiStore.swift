import Foundation
import Combine
#if canImport(WidgetKit)
import WidgetKit
#endif

// MARK: - Shared Persistence Helper (App + Widget Extension)

public enum DeskMiiPersistence {
    private static var hasAppGroupAccess: Bool {
        FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: DeskMiiConfig.appGroupID) != nil
    }

    public static var sharedDefaults: UserDefaults {
        if hasAppGroupAccess, let suite = UserDefaults(suiteName: DeskMiiConfig.appGroupID) {
            return suite
        }
        return .standard
    }

    public static func load() -> DeskMiiSaveData {
        guard let data = sharedDefaults.data(forKey: DeskMiiConfig.saveKey),
              var decoded = try? JSONDecoder().decode(DeskMiiSaveData.self, from: data)
        else {
            return DeskMiiSaveData()
        }
        applyElapsedTime(to: &decoded, now: Date())
        return decoded
    }

    public static func save(_ saveData: DeskMiiSaveData, reloadWidgets: Bool = true) {
        var copy = saveData
        copy.lastUpdatedAt = Date()
        if let encoded = try? JSONEncoder().encode(copy) {
            sharedDefaults.set(encoded, forKey: DeskMiiConfig.saveKey)
        }
        if reloadWidgets && hasAppGroupAccess {
            #if canImport(WidgetKit)
            WidgetCenter.shared.reloadAllTimelines()
            #endif
        }
    }

    /// Simuliert sanften Bedürfnis-Verfall zwischen zwei Öffnungen (oder Widget-Ticks)
    public static func applyElapsedTime(to state: inout DeskMiiSaveData, now: Date) {
        let elapsed = max(0, min(60 * 60 * 12, now.timeIntervalSince(state.lastUpdatedAt)))
        guard elapsed >= 5 else { return }
        let minutes = elapsed / 60.0

        if state.isSleeping {
            state.needs.energy += minutes * 4.8
            state.needs.hunger -= minutes * 0.25
            state.needs.hygiene -= minutes * 0.12
            if state.needs.energy >= 99 {
                state.isSleeping = false
                state.lastSpeech = "Ausgeschlafen! Guten Morgen!"
            }
        } else {
            state.needs.hunger -= minutes * 0.65
            state.needs.hygiene -= minutes * 0.42
            state.needs.happiness -= minutes * 0.48
            state.needs.energy -= minutes * 0.52
            // Passive Idle-Münzen (1 Coin alle 15 Sekunden, gedeckelt pro Pause)
            let earned = min(30, Int(elapsed / 15.0))
            state.progress.coins += earned
        }
        state.needs.clampAll()
        state.lastUpdatedAt = now
    }

    public static func computedMood(for state: DeskMiiSaveData) -> MoodState {
        if state.isSleeping { return .sleeping }
        let minNeed = min(state.needs.hunger, state.needs.hygiene, state.needs.happiness, state.needs.energy)
        if minNeed < 14 { return .critical }
        if state.needs.hunger < 34 { return .hungry }
        if state.needs.hygiene < 38 { return .dirty }
        if state.needs.energy < 38 { return .sleepy }
        if state.needs.happiness >= 72 && minNeed >= 55 { return .happy }
        return .content
    }
}

// MARK: - Observable Store for SwiftUI Views

@MainActor
public final class DeskMiiStore: ObservableObject {
    @Published public var state: DeskMiiSaveData

    public init() {
        self.state = DeskMiiPersistence.load()
    }

    public func reloadFromSharedStorage() {
        self.state = DeskMiiPersistence.load()
    }

    public func persist(reloadWidgets: Bool = true) {
        DeskMiiPersistence.save(state, reloadWidgets: reloadWidgets)
    }

    public var currentMood: MoodState {
        DeskMiiPersistence.computedMood(for: state)
    }

    public func feed(_ food: FoodItem) -> Bool {
        guard state.progress.coins >= food.cost else {
            state.lastSpeech = "Nicht genug Münzen für \(food.name)!"
            return false
        }
        state.progress.coins -= food.cost
        state.isSleeping = false
        state.needs.hunger += food.hungerGain
        state.needs.happiness += food.happinessGain
        state.needs.energy += food.energyGain
        state.needs.hygiene += food.hygieneDelta
        state.needs.clampAll()
        state.progress.careActions += 1
        state.progress.addXP(12)
        state.lastSpeech = "Mmh, \(food.name)! Richtig lecker!"
        persist()
        return true
    }

    public func wash(amount: Double = 36) {
        state.isSleeping = false
        state.needs.hygiene += amount
        state.needs.happiness += 8
        state.needs.clampAll()
        state.progress.careActions += 1
        state.progress.addXP(10)
        state.lastSpeech = "Ah, wieder blitzsauber!"
        persist()
    }

    public func pet() {
        state.isSleeping = false
        state.needs.happiness += 14
        state.needs.clampAll()
        state.progress.careActions += 1
        state.progress.addXP(8)
        state.lastSpeech = "Hehe, das tut gut!"
        persist()
    }

    public func toggleSleep() {
        state.isSleeping.toggle()
        state.lastSpeech = state.isSleeping ? "Gute Nacht… zZz" : "Wieder wach und startklar!"
        persist()
    }

    public func applyEraOutfit(_ outfit: EraOutfit) {
        state.profile.topStyle = outfit.topStyle
        state.profile.shirtColorHex = outfit.shirtColorHex
        state.profile.pantsStyle = outfit.pantsStyle
        state.profile.pantsColorHex = outfit.pantsColorHex
        state.profile.shoesStyle = outfit.shoesStyle
        state.profile.shoesColorHex = outfit.shoesColorHex
        state.lastSpeech = "Neuer Look: \(outfit.name)!"
        persist()
    }

    public func randomizeProfile() {
        var p = state.profile
        p.skinToneHex = DeskMiiCatalog.skinTones.randomElement() ?? p.skinToneHex
        p.hairStyle = HairStyle.allCases.randomElement() ?? .sidePart
        p.hairColorHex = DeskMiiCatalog.hairColors.randomElement() ?? p.hairColorHex
        p.face.headShape = HeadShape.allCases.randomElement() ?? .oval
        p.face.eyeStyle = EyeStyle.allCases.randomElement() ?? .classic
        p.face.eyebrowStyle = EyebrowStyle.allCases.randomElement() ?? .arched
        p.face.noseStyle = NoseStyle.allCases.randomElement() ?? .triangle
        p.face.mouthStyle = MouthStyle.allCases.randomElement() ?? .smile
        p.glasses = Bool.random() ? (GlassesStyle.allCases.randomElement() ?? .none) : .none
        p.hat = Bool.random() ? (HatStyle.allCases.randomElement() ?? .none) : .none
        if let outfit = DeskMiiCatalog.eraOutfits.randomElement() {
            p.topStyle = outfit.topStyle
            p.shirtColorHex = outfit.shirtColorHex
            p.pantsStyle = outfit.pantsStyle
            p.pantsColorHex = outfit.pantsColorHex
            p.shoesStyle = outfit.shoesStyle
            p.shoesColorHex = outfit.shoesColorHex
        }
        state.profile = p
        state.lastSpeech = "Zufalls-Style aktiviert!"
        persist()
    }

    public func tickRealtime(dt: Double, isActiveWork: Bool) {
        let minutes = dt / 60.0
        if state.isSleeping {
            state.needs.energy += minutes * 12.0
            state.needs.hunger -= minutes * 0.25
            if state.needs.energy >= 100 {
                state.isSleeping = false
                state.lastSpeech = "Volle Energie! Bin wieder wach!"
            }
        } else {
            state.needs.hunger -= minutes * 0.85
            state.needs.hygiene -= minutes * 0.55
            state.needs.happiness -= minutes * 0.60
            state.needs.energy -= minutes * 0.65
        }
        state.needs.clampAll()
        _ = isActiveWork
    }

    public func earnCoins(_ amount: Int) {
        state.progress.coins += amount
    }
}
