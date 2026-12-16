import Foundation
import Combine

@MainActor
public final class DeskMiiStore: ObservableObject {
    private static let saveKey = "deskmii_macos_save_v1"

    @Published public var state: DeskMiiSaveData

    public init() {
        if let data = UserDefaults.standard.data(forKey: Self.saveKey),
           var decoded = try? JSONDecoder().decode(DeskMiiSaveData.self, from: data) {
            Self.applyElapsedTime(to: &decoded, now: Date())
            self.state = decoded
        } else {
            self.state = DeskMiiSaveData()
        }
    }

    public func persist() {
        var copy = state
        copy.lastUpdatedAt = Date()
        if let encoded = try? JSONEncoder().encode(copy) {
            UserDefaults.standard.set(encoded, forKey: Self.saveKey)
        }
    }

    private static func applyElapsedTime(to state: inout DeskMiiSaveData, now: Date) {
        let elapsed = max(0, min(60 * 60 * 12, now.timeIntervalSince(state.lastUpdatedAt)))
        guard elapsed >= 10 else { return }
        let minutes = elapsed / 60.0
        if state.isSleeping {
            state.needs.energy += minutes * 4.5
            state.needs.hunger -= minutes * 0.2
            if state.needs.energy >= 99 { state.isSleeping = false }
        } else {
            state.needs.hunger -= minutes * 0.45
            state.needs.hygiene -= minutes * 0.30
            state.needs.happiness -= minutes * 0.35
            state.needs.energy -= minutes * 0.38
            let earned = min(30, Int(elapsed / 15.0))
            state.progress.coins += earned
        }
        state.needs.clampAll()
        state.lastUpdatedAt = now
    }

    public var currentMood: MoodState {
        if state.isSleeping { return .sleeping }
        let minNeed = min(state.needs.hunger, state.needs.hygiene, state.needs.happiness, state.needs.energy)
        if minNeed < 14 { return .critical }
        if state.needs.hunger < 34 { return .hungry }
        if state.needs.hygiene < 38 { return .dirty }
        if state.needs.energy < 38 { return .sleepy }
        if state.needs.happiness >= 72 && minNeed >= 55 { return .happy }
        return .content
    }

    public func feed(_ food: FoodItem) -> Bool {
        guard state.progress.coins >= food.cost else { return false }
        state.progress.coins -= food.cost
        state.isSleeping = false
        state.needs.hunger += food.hungerGain
        state.needs.happiness += food.happinessGain
        state.needs.energy += food.energyGain
        state.needs.hygiene += food.hygieneDelta
        state.needs.clampAll()
        state.progress.careActions += 1
        state.progress.addXP(12)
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
        persist()
    }

    public func pet() {
        state.isSleeping = false
        state.needs.happiness += 14
        state.needs.clampAll()
        state.progress.careActions += 1
        state.progress.addXP(8)
        persist()
    }

    public func toggleSleep() {
        state.isSleeping.toggle()
        persist()
    }

    public func applyEraOutfit(_ outfit: EraOutfit) {
        state.profile.topStyle = outfit.topStyle
        state.profile.shirtColorHex = outfit.shirtColorHex
        state.profile.pantsStyle = outfit.pantsStyle
        state.profile.pantsColorHex = outfit.pantsColorHex
        state.profile.shoesStyle = outfit.shoesStyle
        state.profile.shoesColorHex = outfit.shoesColorHex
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
        persist()
    }

    public func tickRealtime(dt: Double) {
        let minutes = dt / 60.0
        if state.isSleeping {
            state.needs.energy += minutes * 12.0
            state.needs.hunger -= minutes * 0.25
            if state.needs.energy >= 100 {
                state.isSleeping = false
            }
        } else {
            state.needs.hunger -= minutes * 0.72
            state.needs.hygiene -= minutes * 0.45
            state.needs.happiness -= minutes * 0.48
            state.needs.energy -= minutes * 0.52
        }
        state.needs.clampAll()
    }

    public func earnCoins(_ amount: Int) {
        state.progress.coins += amount
    }
}
