import Foundation
import CoreGraphics

// MARK: - Shared App Group Configuration

public enum DeskMiiConfig {
    /// Trage diese App Group ID in Xcode bei BEIDEN Targets ein
    /// (DeskMiiApp UND DeskMiiWidget -> Signing & Capabilities -> + App Groups).
    /// Falls sie noch nicht eingerichtet ist, faellt DeskMii automatisch sicher auf UserDefaults.standard zurueck.
    public static let appGroupID = "group.com.deskmii.ipad.shared"
    public static let saveKey = "deskmii_ipad_save_v1"
}

// MARK: - Style Enums

public enum HeadShape: String, CaseIterable, Codable, Sendable, Identifiable {
    case oval, round, square, heart, long, chubby, slimV, diamond
    public var id: String { rawValue }
    public var label: String {
        switch self {
        case .oval: return "Oval"
        case .round: return "Rund"
        case .square: return "Kantig"
        case .heart: return "Herz"
        case .long: return "Schmal"
        case .chubby: return "Weich"
        case .slimV: return "V-Kinn"
        case .diamond: return "Diamant"
        }
    }
}

public enum EyeStyle: String, CaseIterable, Codable, Sendable, Identifiable {
    case classic, roundBig, almond, happyArc, coolHalf, sparkle, sleepy, determined, catEye, dotMinimal
    public var id: String { rawValue }
    public var label: String {
        switch self {
        case .classic: return "Klassisch"
        case .roundBig: return "Groß & Rund"
        case .almond: return "Mandel"
        case .happyArc: return "Fröhlich"
        case .coolHalf: return "Cool"
        case .sparkle: return "Glanz"
        case .sleepy: return "Entspannt"
        case .determined: return "Fokussiert"
        case .catEye: return "Katzenauge"
        case .dotMinimal: return "Retro Punkt"
        }
    }
}

public enum EyebrowStyle: String, CaseIterable, Codable, Sendable, Identifiable {
    case flat, arched, thick, thin, bushy, angled, worried, curved, none
    public var id: String { rawValue }
    public var label: String {
        switch self {
        case .flat: return "Gerade"
        case .arched: return "Gebogen"
        case .thick: return "Kräftig"
        case .thin: return "Fein"
        case .bushy: return "Buschig"
        case .angled: return "Markant"
        case .worried: return "Sanft"
        case .curved: return "Weich"
        case .none: return "Keine"
        }
    }
}

public enum NoseStyle: String, CaseIterable, Codable, Sendable, Identifiable {
    case button, triangle, rounded, long, pointed, flat, dot
    public var id: String { rawValue }
    public var label: String {
        switch self {
        case .button: return "Knopf"
        case .triangle: return "Mii-Klassik"
        case .rounded: return "Rund"
        case .long: return "Lang"
        case .pointed: return "Spitz"
        case .flat: return "Flach"
        case .dot: return "Klein"
        }
    }
}

public enum MouthStyle: String, CaseIterable, Codable, Sendable, Identifiable {
    case smile, grin, neutral, smirk, cat, openHappy, pout, smallO
    public var id: String { rawValue }
    public var label: String {
        switch self {
        case .smile: return "Lächeln"
        case .grin: return "Breites Grinsen"
        case .neutral: return "Neutral"
        case .smirk: return "Schmunzeln"
        case .cat: return "Katzenmund"
        case .openHappy: return "Offen"
        case .pout: return "Schmollen"
        case .smallO: return "Überrascht"
        }
    }
}

public enum HairStyle: String, CaseIterable, Codable, Sendable, Identifiable {
    case classicShort, sidePart, spiky, messyCurly, bob, longStraight, ponytail, buzz, afro, wolfCut, beanieHair, bald
    public var id: String { rawValue }
    public var label: String {
        switch self {
        case .classicShort: return "Mii-Kurz"
        case .sidePart: return "Seitenscheitel"
        case .spiky: return "Spiky"
        case .messyCurly: return "Locken"
        case .bob: return "Bob"
        case .longStraight: return "Lang Glatt"
        case .ponytail: return "Zopf"
        case .buzz: return "Buzzcut"
        case .afro: return "Afro"
        case .wolfCut: return "Wolf Cut"
        case .beanieHair: return "Skater-Fransen"
        case .bald: return "Glatze"
        }
    }
}

public enum BeardStyle: String, CaseIterable, Codable, Sendable, Identifiable {
    case none, stubble, goatee, fullBeard, mustache
    public var id: String { rawValue }
    public var label: String {
        switch self {
        case .none: return "Kein Bart"
        case .stubble: return "3-Tage-Bart"
        case .goatee: return "Kinnbart"
        case .fullBeard: return "Vollbart"
        case .mustache: return "Schnurrbart"
        }
    }
}

public enum GlassesStyle: String, CaseIterable, Codable, Sendable, Identifiable {
    case none, round, square, shades, aviator, catEye
    public var id: String { rawValue }
    public var label: String {
        switch self {
        case .none: return "Keine"
        case .round: return "Rund"
        case .square: return "Eckig"
        case .shades: return "Sonnenbrille"
        case .aviator: return "Pilot"
        case .catEye: return "Cat-Eye"
        }
    }
}

public enum HatStyle: String, CaseIterable, Codable, Sendable, Identifiable {
    case none, cap, beanie, bucket, crown, headphones
    public var id: String { rawValue }
    public var label: String {
        switch self {
        case .none: return "Keiner"
        case .cap: return "Basecap"
        case .beanie: return "Beanie"
        case .bucket: return "Bucket Hat"
        case .crown: return "Krone"
        case .headphones: return "Kopfhörer"
        }
    }
}

public enum TopStyle: String, CaseIterable, Codable, Sendable, Identifiable {
    case classicMii, hoodie, oversizedTee, puffer, varsity, flannel, denimJacket, trackJacket, jersey, polo, turtleneck, suit
    public var id: String { rawValue }
    public var label: String {
        switch self {
        case .classicMii: return "Classic Mii"
        case .hoodie: return "Hoodie"
        case .oversizedTee: return "Oversized Tee"
        case .puffer: return "Puffer-Jacke"
        case .varsity: return "College-Jacke"
        case .flannel: return "90s Flannel"
        case .denimJacket: return "Jeansjacke"
        case .trackJacket: return "80s Track"
        case .jersey: return "Trikot"
        case .polo: return "Polo-Shirt"
        case .turtleneck: return "Rollkragen"
        case .suit: return "Anzug"
        }
    }

    public var isShortSleeve: Bool {
        switch self {
        case .oversizedTee, .polo, .jersey: return true
        default: return false
        }
    }
}

public enum PantsStyle: String, CaseIterable, Codable, Sendable, Identifiable {
    case baggyJeans, classic, cargo, joggers, shorts, flared, pleatedSkirt, chinos
    public var id: String { rawValue }
    public var label: String {
        switch self {
        case .baggyJeans: return "Baggy Jeans"
        case .classic: return "Classic Hose"
        case .cargo: return "Cargo-Hose"
        case .joggers: return "Jogginghose"
        case .shorts: return "Shorts"
        case .flared: return "70s Schlaghose"
        case .pleatedSkirt: return "Faltenrock"
        case .chinos: return "Chinos"
        }
    }
}

public enum ShoesStyle: String, CaseIterable, Codable, Sendable, Identifiable {
    case chunky, sneaker, hightops, sport, boots, loafers, slippers
    public var id: String { rawValue }
    public var label: String {
        switch self {
        case .chunky: return "Chunky Sneaker"
        case .sneaker: return "Classic Sneaker"
        case .hightops: return "High-Tops"
        case .sport: return "Laufschuhe"
        case .boots: return "Boots"
        case .loafers: return "Loafer"
        case .slippers: return "Hausschuhe"
        }
    }
}

public enum ActivityKind: String, CaseIterable, Codable, Sendable, Identifiable {
    case none, doc, mail, video, music
    public var id: String { rawValue }
    public var label: String {
        switch self {
        case .none: return "Automatisch"
        case .doc: return "Lesen"
        case .mail: return "Schreiben"
        case .video: return "Video"
        case .music: return "Musik"
        }
    }
}

public enum MoodState: String, Codable, Sendable {
    case happy, content, hungry, dirty, sleepy, sleeping, playing, climbing, pickedUp, working, critical

    public var germanLabel: String {
        switch self {
        case .happy: return "Bestens gelaunt"
        case .content: return "Entspannt"
        case .hungry: return "Hungrig"
        case .dirty: return "Muss duschen"
        case .sleepy: return "Müde"
        case .sleeping: return "Schläft"
        case .playing: return "Spielt Ball"
        case .climbing: return "Klettert"
        case .pickedUp: return "In der Luft"
        case .working: return "Aktiv dabei"
        case .critical: return "Braucht Pflege"
        }
    }
}

// MARK: - Profile & Needs Models

public struct MiiFaceConfig: Codable, Equatable, Sendable {
    public var headShape: HeadShape = .oval
    public var eyeStyle: EyeStyle = .classic
    public var eyeColorHex: String = "#1E293B"
    public var eyeSize: Double = 1.0
    public var eyeSpacing: Double = 0.0
    public var eyeY: Double = 0.0
    public var eyebrowStyle: EyebrowStyle = .arched
    public var noseStyle: NoseStyle = .triangle
    public var mouthStyle: MouthStyle = .smile
    public var beardStyle: BeardStyle = .none
    public var blushEnabled: Bool = true
    public var frecklesEnabled: Bool = false
    public var moleEnabled: Bool = false

    public init() {}
}

public struct MiiProfile: Codable, Equatable, Sendable {
    public var name: String = "Mii"
    public var skinToneHex: String = "#F4C9A8"
    public var hairStyle: HairStyle = .sidePart
    public var hairColorHex: String = "#3B281E"
    public var face: MiiFaceConfig = MiiFaceConfig()
    public var glasses: GlassesStyle = .none
    public var glassesColorHex: String = "#1E293B"
    public var hat: HatStyle = .none
    public var hatColorHex: String = "#2563EB"
    public var topStyle: TopStyle = .hoodie
    public var shirtColorHex: String = "#2563EB"
    public var pantsStyle: PantsStyle = .baggyJeans
    public var pantsColorHex: String = "#5B82B8"
    public var shoesStyle: ShoesStyle = .chunky
    public var shoesColorHex: String = "#F1F5F9"
    public var bodyWidth: Double = 1.0
    public var bodyHeight: Double = 1.0

    public init() {}
}

public struct NeedsState: Codable, Equatable, Sendable {
    public var hunger: Double = 82
    public var hygiene: Double = 86
    public var happiness: Double = 84
    public var energy: Double = 88

    public init(hunger: Double = 82, hygiene: Double = 86, happiness: Double = 84, energy: Double = 88) {
        self.hunger = hunger
        self.hygiene = hygiene
        self.happiness = happiness
        self.energy = energy
    }

    public mutating func clampAll() {
        hunger = min(100, max(0, hunger))
        hygiene = min(100, max(0, hygiene))
        happiness = min(100, max(0, happiness))
        energy = min(100, max(0, energy))
    }

    public func statusLabel(for value: Double, kind: String) -> String {
        switch kind {
        case "hunger":
            if value >= 70 { return "Satt" }
            if value >= 38 { return "Appetit" }
            return "Hungrig!"
        case "hygiene":
            if value >= 70 { return "Sauber" }
            if value >= 40 { return "Staubig" }
            return "Dreckig!"
        case "happiness":
            if value >= 70 { return "Happy" }
            if value >= 40 { return "Okay" }
            return "Gelangweilt"
        default:
            if value >= 70 { return "Wach" }
            if value >= 42 { return "Müde" }
            return "Erschöpft!"
        }
    }
}

public struct BuddyProgress: Codable, Equatable, Sendable {
    public var level: Int = 1
    public var xp: Int = 0
    public var coins: Int = 65
    public var careActions: Int = 0

    public init() {}

    public var xpForNextLevel: Int {
        60 + (level - 1) * 35
    }

    public mutating func addXP(_ amount: Int) {
        xp += amount
        while xp >= xpForNextLevel {
            xp -= xpForNextLevel
            level += 1
            coins += 20
        }
    }
}

public struct DeskMiiSaveData: Codable, Equatable, Sendable {
    public var profile: MiiProfile = MiiProfile()
    public var needs: NeedsState = NeedsState()
    public var progress: BuddyProgress = BuddyProgress()
    public var isSleeping: Bool = false
    public var darkMode: Bool = true
    public var instantEat: Bool = true
    public var manualActivity: ActivityKind = .none
    public var lastSpeech: String = "Hey! Bereit für dein iPad?"
    public var lastUpdatedAt: Date = Date()

    public init() {}
}

// MARK: - Food Catalog & Era Outfits

public struct FoodItem: Identifiable, Sendable {
    public let id: String
    public let name: String
    public let emoji: String
    public let cost: Int
    public let hungerGain: Double
    public let happinessGain: Double
    public let energyGain: Double
    public let hygieneDelta: Double
}

public struct EraOutfit: Identifiable, Sendable {
    public let id: String
    public let name: String
    public let era: String
    public let topStyle: TopStyle
    public let shirtColorHex: String
    public let pantsStyle: PantsStyle
    public let pantsColorHex: String
    public let shoesStyle: ShoesStyle
    public let shoesColorHex: String
}

public enum DeskMiiCatalog {
    public static let skinTones: [String] = [
        "#FCE2CE", "#F6D5BE", "#F4C9A8", "#EAB58D",
        "#D89B6F", "#BD7E52", "#9A5E3B", "#734229", "#4E2B1A"
    ]

    public static let hairColors: [String] = [
        "#1C1917", "#3B281E", "#6B4423", "#A4713F",
        "#D8B26E", "#B9382C", "#D97706", "#94A3B8",
        "#E2E8F0", "#2563EB", "#DB2777", "#7C3AED"
    ]

    public static let shirtColors: [(name: String, hex: String)] = [
        ("Wii-Blau", "#2563EB"),
        ("Smaragd", "#16A34A"),
        ("Karmesin", "#DC2626"),
        ("Schwarz", "#1E293B"),
        ("Schneeweiß", "#F1F5F9"),
        ("Sonnengelb", "#EAB308"),
        ("Violett", "#7C3AED"),
        ("Orange", "#EA580C"),
        ("Pink", "#EC4899"),
        ("Türkis", "#0891B2"),
        ("Oliv", "#4D5D3B"),
        ("Beige", "#C8B69E"),
    ]

    public static let pantsColors: [(name: String, hex: String)] = [
        ("Light Denim", "#608BC1"),
        ("Dark Denim", "#2C4266"),
        ("Washed Black", "#272A32"),
        ("Khaki", "#A99272"),
        ("Cargo Oliv", "#4B5942"),
        ("Hellgrau", "#94A3B8"),
        ("Braun", "#5C4033"),
        ("Creme", "#DDD4C2"),
    ]

    public static let shoesColors: [(name: String, hex: String)] = [
        ("Weiß", "#F1F5F9"),
        ("Schwarz", "#18181B"),
        ("Rot", "#DC2626"),
        ("Blau", "#2563EB"),
        ("Creme", "#E7DEC8"),
        ("Braun", "#78350F"),
        ("Oliv", "#4D5D3B"),
    ]

    public static let foods: [FoodItem] = [
        FoodItem(id: "bread", name: "Brot", emoji: "🍞", cost: 0, hungerGain: 16, happinessGain: 3, energyGain: 4, hygieneDelta: -2),
        FoodItem(id: "apple", name: "Apfel", emoji: "🍎", cost: 4, hungerGain: 20, happinessGain: 8, energyGain: 8, hygieneDelta: 0),
        FoodItem(id: "pretzel", name: "Brezel", emoji: "🥨", cost: 6, hungerGain: 24, happinessGain: 10, energyGain: 6, hygieneDelta: -2),
        FoodItem(id: "donut", name: "Donut", emoji: "🍩", cost: 9, hungerGain: 22, happinessGain: 18, energyGain: 10, hygieneDelta: -5),
        FoodItem(id: "pizza", name: "Pizza", emoji: "🍕", cost: 14, hungerGain: 38, happinessGain: 16, energyGain: 8, hygieneDelta: -7),
        FoodItem(id: "ramen", name: "Ramen", emoji: "🍜", cost: 18, hungerGain: 46, happinessGain: 20, energyGain: 12, hygieneDelta: -4),
        FoodItem(id: "doener", name: "Döner", emoji: "🥙", cost: 20, hungerGain: 54, happinessGain: 24, energyGain: 10, hygieneDelta: -8),
        FoodItem(id: "energy", name: "Energy", emoji: "⚡", cost: 16, hungerGain: 8, happinessGain: 14, energyGain: 45, hygieneDelta: -1),
    ]

    public static let eraOutfits: [EraOutfit] = [
        EraOutfit(id: "street_2020s", name: "Streetwear Baggy", era: "2020s", topStyle: .hoodie, shirtColorHex: "#1E293B", pantsStyle: .baggyJeans, pantsColorHex: "#608BC1", shoesStyle: .chunky, shoesColorHex: "#F1F5F9"),
        EraOutfit(id: "y2k_skater", name: "Y2K Skater", era: "2000s", topStyle: .oversizedTee, shirtColorHex: "#F1F5F9", pantsStyle: .baggyJeans, pantsColorHex: "#2C4266", shoesStyle: .chunky, shoesColorHex: "#18181B"),
        EraOutfit(id: "grunge_90s", name: "90s Grunge", era: "90s", topStyle: .flannel, shirtColorHex: "#DC2626", pantsStyle: .baggyJeans, pantsColorHex: "#272A32", shoesStyle: .boots, shoesColorHex: "#18181B"),
        EraOutfit(id: "retro_80s", name: "80s Tracksuit", era: "80s", topStyle: .trackJacket, shirtColorHex: "#0891B2", pantsStyle: .joggers, pantsColorHex: "#272A32", shoesStyle: .hightops, shoesColorHex: "#F1F5F9"),
        EraOutfit(id: "disco_70s", name: "70s Groove", era: "70s", topStyle: .turtleneck, shirtColorHex: "#EA580C", pantsStyle: .flared, pantsColorHex: "#5C4033", shoesStyle: .loafers, shoesColorHex: "#78350F"),
        EraOutfit(id: "varsity_campus", name: "Campus Varsity", era: "90s", topStyle: .varsity, shirtColorHex: "#16A34A", pantsStyle: .chinos, pantsColorHex: "#A99272", shoesStyle: .hightops, shoesColorHex: "#F1F5F9"),
        EraOutfit(id: "gorpcore_puffer", name: "Winter Puffer", era: "2020s", topStyle: .puffer, shirtColorHex: "#4D5D3B", pantsStyle: .cargo, pantsColorHex: "#272A32", shoesStyle: .boots, shoesColorHex: "#78350F"),
        EraOutfit(id: "wii_classic", name: "Wii Klassiker", era: "Wii", topStyle: .classicMii, shirtColorHex: "#2563EB", pantsStyle: .classic, pantsColorHex: "#272A32", shoesStyle: .sneaker, shoesColorHex: "#F1F5F9"),
        EraOutfit(id: "summer_jersey", name: "Court Jersey", era: "2000s", topStyle: .jersey, shirtColorHex: "#7C3AED", pantsStyle: .shorts, pantsColorHex: "#272A32", shoesStyle: .sport, shoesColorHex: "#F1F5F9"),
        EraOutfit(id: "smart_business", name: "Clean Business", era: "Pro", topStyle: .suit, shirtColorHex: "#1E293B", pantsStyle: .chinos, pantsColorHex: "#272A32", shoesStyle: .loafers, shoesColorHex: "#18181B"),
    ]

    public static let idleLines: [String] = [
        "Alles entspannt hier!",
        "Schöner Tag auf dem iPad.",
        "Hast du ein Fenster zum Klettern?",
        "Ich verdien nebenbei ein paar Coins.",
        "Lust auf eine Runde Ball?",
        "Mein Outfit sitzt heute richtig gut!",
        "Tipp mich einfach an, wenn was ist.",
        "Kurze Pause muss auch mal sein."
    ]
}
