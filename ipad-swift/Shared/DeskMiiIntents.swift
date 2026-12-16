import Foundation
import AppIntents

// MARK: - iPadOS 17+ Interactive Home Screen Widget Actions
// Diese Datei muss in BEIDEN Xcode-Targets (DeskMiiApp + DeskMiiWidget) enthalten sein.

public struct FeedMiiIntent: AppIntent {
    public static var title: LocalizedStringResource { "Mii füttern" }
    public static var description: IntentDescription? {
        IntentDescription("Gibt deinem Mii direkt vom iPad-Homescreen etwas zu essen.")
    }

    public init() {}

    public func perform() async throws -> some IntentResult {
        var save = DeskMiiPersistence.load()
        save.isSleeping = false
        save.needs.hunger += 28
        save.needs.happiness += 8
        save.needs.energy += 6
        save.needs.clampAll()
        save.progress.careActions += 1
        save.progress.addXP(10)
        save.lastSpeech = "Lecker Snack direkt vom Homescreen!"
        DeskMiiPersistence.save(save, reloadWidgets: true)
        return .result()
    }
}

public struct WashMiiIntent: AppIntent {
    public static var title: LocalizedStringResource { "Mii waschen" }
    public static var description: IntentDescription? {
        IntentDescription("Macht deinen Mii direkt auf dem iPad-Homescreen wieder sauber.")
    }

    public init() {}

    public func perform() async throws -> some IntentResult {
        var save = DeskMiiPersistence.load()
        save.isSleeping = false
        save.needs.hygiene += 38
        save.needs.happiness += 8
        save.needs.clampAll()
        save.progress.careActions += 1
        save.progress.addXP(10)
        save.lastSpeech = "Frisch geduscht! Blitzsauber!"
        DeskMiiPersistence.save(save, reloadWidgets: true)
        return .result()
    }
}

public struct PetMiiIntent: AppIntent {
    public static var title: LocalizedStringResource { "Mii streicheln" }
    public static var description: IntentDescription? {
        IntentDescription("Muntert deinen Mii direkt auf dem Homescreen auf.")
    }

    public init() {}

    public func perform() async throws -> some IntentResult {
        var save = DeskMiiPersistence.load()
        save.isSleeping = false
        save.needs.happiness += 20
        save.needs.clampAll()
        save.progress.coins += 2
        save.progress.careActions += 1
        save.progress.addXP(8)
        save.lastSpeech = "Hehe, danke fürs Streicheln! (+2 $)"
        DeskMiiPersistence.save(save, reloadWidgets: true)
        return .result()
    }
}

public struct ToggleSleepMiiIntent: AppIntent {
    public static var title: LocalizedStringResource { "Schlaf umschalten" }
    public static var description: IntentDescription? {
        IntentDescription("Legt deinen Mii schlafen oder weckt ihn auf.")
    }

    public init() {}

    public func perform() async throws -> some IntentResult {
        var save = DeskMiiPersistence.load()
        save.isSleeping.toggle()
        if !save.isSleeping && save.needs.energy < 25 {
            save.needs.energy = 30
        }
        save.lastSpeech = save.isSleeping ? "Gute Nacht… zZz" : "Guten Morgen! Auf geht's!"
        DeskMiiPersistence.save(save, reloadWidgets: true)
        return .result()
    }
}
