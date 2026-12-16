import SwiftUI

// MARK: - Authentisches Nintendo Wii / Wii U Mii-Maker Anpassungsmenü

public struct WiiMiiStudioView: View {
    @ObservedObject public var store: DeskMiiStore
    @Environment(\.dismiss) private var dismiss

    enum StudioTab: String, CaseIterable, Identifiable {
        case head = "Kopf"
        case hair = "Haare"
        case eyes = "Augen"
        case face = "Gesicht"
        case outfit = "Outfits"
        case gear = "Zubehör"

        var id: String { rawValue }
        var icon: String {
            switch self {
            case .head: return "face.smiling"
            case .hair: return "scissors"
            case .eyes: return "eye"
            case .face: return "mouth"
            case .outfit: return "tshirt.fill"
            case .gear: return "eyeglasses"
            }
        }
    }

    @State private var selectedTab: StudioTab = .outfit

    public init(store: DeskMiiStore) {
        self.store = store
    }

    public var body: some View {
        VStack(spacing: 0) {
            // Wii Glossy Aqua-Silver Top Tab Ribbon
            wiiTopRibbon

            // Split Studio Stage (Links: Wii-Podest · Rechts: Bevel-Kacheln)
            GeometryReader { geo in
                let isWide = geo.size.width > 680
                if isWide {
                    HStack(spacing: 0) {
                        wiiPreviewStage
                            .frame(width: min(320, geo.size.width * 0.36))
                        Divider()
                        wiiOptionsPanel
                    }
                } else {
                    VStack(spacing: 0) {
                        wiiPreviewStage
                            .frame(height: 230)
                        Divider()
                        wiiOptionsPanel
                    }
                }
            }

            // Wii Glossy Bottom Bar
            wiiBottomBar
        }
        .background(Color(red: 0.90, green: 0.94, blue: 0.97))
        .preferredColorScheme(.light)
    }

    // MARK: - Top Wii Ribbon

    private var wiiTopRibbon: some View {
        HStack(spacing: 8) {
            Text("Mii-Kanal")
                .font(.system(size: 16, weight: .heavy, design: .rounded))
                .foregroundStyle(Color(red: 0.14, green: 0.32, blue: 0.48))
                .padding(.trailing, 6)

            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    ForEach(StudioTab.allCases) { tab in
                        let active = selectedTab == tab
                        Button {
                            selectedTab = tab
                        } label: {
                            HStack(spacing: 6) {
                                Image(systemName: tab.icon)
                                    .font(.system(size: 14, weight: .bold))
                                Text(tab.rawValue)
                                    .font(.system(size: 13, weight: .bold, design: .rounded))
                            }
                            .padding(.horizontal, 14)
                            .padding(.vertical, 9)
                            .foregroundStyle(active ? Color.white : Color(red: 0.22, green: 0.34, blue: 0.44))
                            .background(
                                RoundedRectangle(cornerRadius: 12, style: .continuous)
                                    .fill(
                                        active
                                        ? LinearGradient(colors: [Color(red: 0.16, green: 0.80, blue: 0.48), Color(red: 0.06, green: 0.62, blue: 0.36)], startPoint: .top, endPoint: .bottom)
                                        : LinearGradient(colors: [Color.white, Color(red: 0.88, green: 0.93, blue: 0.96)], startPoint: .top, endPoint: .bottom)
                                    )
                            )
                            .overlay(
                                RoundedRectangle(cornerRadius: 12, style: .continuous)
                                    .stroke(active ? Color(red: 0.05, green: 0.48, blue: 0.28) : Color(red: 0.72, green: 0.82, blue: 0.88), lineWidth: 1.5)
                            )
                            .shadow(color: .black.opacity(active ? 0.16 : 0.06), radius: 3, y: 2)
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
        }
        .padding(.horizontal, 18)
        .padding(.vertical, 12)
        .background(
            LinearGradient(
                colors: [Color(red: 0.95, green: 0.98, blue: 1.0), Color(red: 0.82, green: 0.90, blue: 0.95)],
                startPoint: .top,
                endPoint: .bottom
            )
        )
        .overlay(alignment: .bottom) {
            Rectangle().fill(Color(red: 0.68, green: 0.80, blue: 0.88)).frame(height: 1.5)
        }
    }

    // MARK: - Left Wii Pedestal Stage

    private var wiiPreviewStage: some View {
        VStack(spacing: 12) {
            Spacer(minLength: 4)

            ZStack {
                // Wii Studio Spotlight
                RadialGradient(
                    colors: [Color.white, Color(red: 0.84, green: 0.93, blue: 0.98)],
                    center: .center,
                    startRadius: 10,
                    endRadius: 160
                )
                .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
                .overlay(
                    RoundedRectangle(cornerRadius: 20, style: .continuous)
                        .stroke(Color.white, lineWidth: 2)
                )

                // Glänzendes Wii-Podest
                Ellipse()
                    .fill(
                        LinearGradient(
                            colors: [Color(red: 0.72, green: 0.86, blue: 0.95), Color(red: 0.56, green: 0.74, blue: 0.88)],
                            startPoint: .top,
                            endPoint: .bottom
                        )
                    )
                    .frame(width: 150, height: 34)
                    .offset(y: 74)

                // Live 3D Mii-Vorschau (im Studio immer gesund/sauber dargestellt)
                Image(uiImage: DeskMiiRenderer.renderImage(
                    profile: store.state.profile,
                    needs: NeedsState(hunger: 100, hygiene: 100, happiness: 100, energy: 100),
                    isSleeping: false,
                    size: CGSize(width: 180, height: 220),
                    scale: 2.0
                ))
                .resizable()
                .scaledToFit()
                .frame(width: 170, height: 205)
                .offset(y: -4)
            }
            .frame(maxWidth: .infinity)
            .frame(height: 225)
            .padding(.horizontal, 16)

            // Name & Zufall
            HStack(spacing: 8) {
                TextField("Name", text: $store.state.profile.name)
                    .textFieldStyle(.plain)
                    .font(.system(size: 15, weight: .bold, design: .rounded))
                    .padding(.horizontal, 12)
                    .padding(.vertical, 9)
                    .background(Color.white, in: RoundedRectangle(cornerRadius: 10, style: .continuous))
                    .overlay(RoundedRectangle(cornerRadius: 10, style: .continuous).stroke(Color(red: 0.72, green: 0.82, blue: 0.88), lineWidth: 1.5))

                Button {
                    store.randomizeProfile()
                } label: {
                    Label("Zufall", systemImage: "shuffle")
                        .font(.system(size: 13, weight: .bold, design: .rounded))
                        .padding(.horizontal, 12)
                        .padding(.vertical, 9)
                        .background(Color.white, in: RoundedRectangle(cornerRadius: 10, style: .continuous))
                        .overlay(RoundedRectangle(cornerRadius: 10, style: .continuous).stroke(Color(red: 0.72, green: 0.82, blue: 0.88), lineWidth: 1.5))
                }
                .buttonStyle(.plain)
            }
            .padding(.horizontal, 16)

            Spacer(minLength: 4)
        }
        .background(Color(red: 0.87, green: 0.93, blue: 0.97))
    }

    // MARK: - Right Options Grid

    private var wiiOptionsPanel: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                switch selectedTab {
                case .head:
                    sectionTitle("Kopfform")
                    tileGrid(HeadShape.allCases, selected: store.state.profile.face.headShape) { item in
                        store.state.profile.face.headShape = item
                    }
                    sectionTitle("Hautfarbe")
                    colorSwatches(DeskMiiCatalog.skinTones, selectedHex: store.state.profile.skinToneHex) { hex in
                        store.state.profile.skinToneHex = hex
                    }
                    sectionTitle("Proportionen")
                    VStack(spacing: 10) {
                        labeledSlider("Körperbreite", value: $store.state.profile.bodyWidth, range: 0.85...1.20)
                        labeledSlider("Körpergröße", value: $store.state.profile.bodyHeight, range: 0.88...1.16)
                    }

                case .hair:
                    sectionTitle("Frisur")
                    tileGrid(HairStyle.allCases, selected: store.state.profile.hairStyle) { item in
                        store.state.profile.hairStyle = item
                    }
                    sectionTitle("Haarfarbe")
                    colorSwatches(DeskMiiCatalog.hairColors, selectedHex: store.state.profile.hairColorHex) { hex in
                        store.state.profile.hairColorHex = hex
                    }

                case .eyes:
                    sectionTitle("Augenform")
                    tileGrid(EyeStyle.allCases, selected: store.state.profile.face.eyeStyle) { item in
                        store.state.profile.face.eyeStyle = item
                    }
                    sectionTitle("Augenbrauen")
                    tileGrid(EyebrowStyle.allCases, selected: store.state.profile.face.eyebrowStyle) { item in
                        store.state.profile.face.eyebrowStyle = item
                    }
                    sectionTitle("Feinjustierung")
                    VStack(spacing: 10) {
                        labeledSlider("Augengröße", value: $store.state.profile.face.eyeSize, range: 0.80...1.25)
                        labeledSlider("Augenabstand", value: $store.state.profile.face.eyeSpacing, range: -1.0...1.0)
                        labeledSlider("Augenhöhe", value: $store.state.profile.face.eyeY, range: -1.0...1.0)
                    }

                case .face:
                    sectionTitle("Nase")
                    tileGrid(NoseStyle.allCases, selected: store.state.profile.face.noseStyle) { item in
                        store.state.profile.face.noseStyle = item
                    }
                    sectionTitle("Mund")
                    tileGrid(MouthStyle.allCases, selected: store.state.profile.face.mouthStyle) { item in
                        store.state.profile.face.mouthStyle = item
                    }
                    sectionTitle("Bart")
                    tileGrid(BeardStyle.allCases, selected: store.state.profile.face.beardStyle) { item in
                        store.state.profile.face.beardStyle = item
                    }
                    sectionTitle("Details")
                    HStack(spacing: 12) {
                        wiiToggle("Wangenröte", isOn: $store.state.profile.face.blushEnabled)
                        wiiToggle("Sommersprossen", isOn: $store.state.profile.face.frecklesEnabled)
                        wiiToggle("Muttermal", isOn: $store.state.profile.face.moleEnabled)
                    }

                case .outfit:
                    sectionTitle("Ära-Outfits (1-Klick)")
                    LazyVGrid(columns: [GridItem(.adaptive(minimum: 130), spacing: 8)], spacing: 8) {
                        ForEach(DeskMiiCatalog.eraOutfits) { outfit in
                            Button {
                                store.applyEraOutfit(outfit)
                            } label: {
                                VStack(alignment: .leading, spacing: 4) {
                                    Text(outfit.era)
                                        .font(.system(size: 10, weight: .black, design: .rounded))
                                        .foregroundStyle(Color(red: 0.06, green: 0.62, blue: 0.36))
                                    Text(outfit.name)
                                        .font(.system(size: 13, weight: .bold, design: .rounded))
                                        .foregroundStyle(Color(red: 0.14, green: 0.22, blue: 0.30))
                                        .lineLimit(1)
                                }
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .padding(10)
                                .background(Color.white, in: RoundedRectangle(cornerRadius: 12, style: .continuous))
                                .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).stroke(Color(red: 0.74, green: 0.84, blue: 0.90), lineWidth: 1.5))
                            }
                            .buttonStyle(.plain)
                        }
                    }

                    sectionTitle("Oberteil (Ärmel passen sich automatisch an)")
                    tileGrid(TopStyle.allCases, selected: store.state.profile.topStyle) { item in
                        store.state.profile.topStyle = item
                    }
                    colorSwatches(DeskMiiCatalog.shirtColors.map(\.hex), selectedHex: store.state.profile.shirtColorHex) { hex in
                        store.state.profile.shirtColorHex = hex
                    }

                    sectionTitle("Hose (inkl. Baggy Jeans)")
                    tileGrid(PantsStyle.allCases, selected: store.state.profile.pantsStyle) { item in
                        store.state.profile.pantsStyle = item
                    }
                    colorSwatches(DeskMiiCatalog.pantsColors.map(\.hex), selectedHex: store.state.profile.pantsColorHex) { hex in
                        store.state.profile.pantsColorHex = hex
                    }

                    sectionTitle("Schuhe")
                    tileGrid(ShoesStyle.allCases, selected: store.state.profile.shoesStyle) { item in
                        store.state.profile.shoesStyle = item
                    }
                    colorSwatches(DeskMiiCatalog.shoesColors.map(\.hex), selectedHex: store.state.profile.shoesColorHex) { hex in
                        store.state.profile.shoesColorHex = hex
                    }

                case .gear:
                    sectionTitle("Brille")
                    tileGrid(GlassesStyle.allCases, selected: store.state.profile.glasses) { item in
                        store.state.profile.glasses = item
                    }
                    sectionTitle("Hut & Kopfhörer")
                    tileGrid(HatStyle.allCases, selected: store.state.profile.hat) { item in
                        store.state.profile.hat = item
                    }
                    sectionTitle("Hut-Farbe")
                    colorSwatches(DeskMiiCatalog.shirtColors.map(\.hex), selectedHex: store.state.profile.hatColorHex) { hex in
                        store.state.profile.hatColorHex = hex
                    }
                }
            }
            .padding(18)
        }
        .background(Color(red: 0.94, green: 0.97, blue: 0.99))
    }

    // MARK: - Bottom Bar

    private var wiiBottomBar: some View {
        HStack {
            Text("Änderungen werden live auf Homescreen-Widget & PiP übertragen")
                .font(.system(size: 12, weight: .medium, design: .rounded))
                .foregroundStyle(Color(red: 0.34, green: 0.45, blue: 0.54))
            Spacer()
            Button {
                store.persist(reloadWidgets: true)
                dismiss()
            } label: {
                Text("Speichern & Fertig")
                    .font(.system(size: 15, weight: .heavy, design: .rounded))
                    .foregroundStyle(Color.white)
                    .padding(.horizontal, 24)
                    .padding(.vertical, 11)
                    .background(
                        LinearGradient(
                            colors: [Color(red: 0.16, green: 0.80, blue: 0.48), Color(red: 0.06, green: 0.60, blue: 0.34)],
                            startPoint: .top,
                            endPoint: .bottom
                        ),
                        in: Capsule()
                    )
                    .shadow(color: Color(red: 0.06, green: 0.60, blue: 0.34).opacity(0.35), radius: 5, y: 2)
            }
            .buttonStyle(.plain)
        }
        .padding(.horizontal, 20)
        .padding(.vertical, 12)
        .background(Color(red: 0.88, green: 0.93, blue: 0.97))
        .overlay(alignment: .top) {
            Rectangle().fill(Color(red: 0.72, green: 0.82, blue: 0.88)).frame(height: 1.5)
        }
    }

    // MARK: - Reusable Wii Tile Components

    private func sectionTitle(_ text: String) -> some View {
        Text(text)
            .font(.system(size: 13, weight: .heavy, design: .rounded))
            .foregroundStyle(Color(red: 0.20, green: 0.36, blue: 0.48))
    }

    private func displayLabel<T: RawRepresentable>(for item: T) -> String {
        if let v = item as? HeadShape { return v.label }
        if let v = item as? HairStyle { return v.label }
        if let v = item as? EyeStyle { return v.label }
        if let v = item as? EyebrowStyle { return v.label }
        if let v = item as? NoseStyle { return v.label }
        if let v = item as? MouthStyle { return v.label }
        if let v = item as? BeardStyle { return v.label }
        if let v = item as? GlassesStyle { return v.label }
        if let v = item as? HatStyle { return v.label }
        if let v = item as? TopStyle { return v.label }
        if let v = item as? PantsStyle { return v.label }
        if let v = item as? ShoesStyle { return v.label }
        return String(describing: item.rawValue)
    }

    private func tileGrid<T: Identifiable & Equatable>(
        _ items: [T],
        selected: T,
        onSelect: @escaping (T) -> Void
    ) -> some View where T: RawRepresentable {
        LazyVGrid(columns: [GridItem(.adaptive(minimum: 112), spacing: 8)], spacing: 8) {
            ForEach(items) { item in
                let isSelected = item == selected
                let title = displayLabel(for: item)

                Button {
                    onSelect(item)
                    store.persist(reloadWidgets: true)
                } label: {
                    Text(title)
                        .font(.system(size: 13, weight: .bold, design: .rounded))
                        .foregroundStyle(isSelected ? Color.white : Color(red: 0.16, green: 0.26, blue: 0.36))
                        .lineLimit(1)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 10)
                        .padding(.horizontal, 8)
                        .background(
                            RoundedRectangle(cornerRadius: 11, style: .continuous)
                                .fill(
                                    isSelected
                                    ? LinearGradient(colors: [Color(red: 0.16, green: 0.80, blue: 0.48), Color(red: 0.06, green: 0.62, blue: 0.36)], startPoint: .top, endPoint: .bottom)
                                    : LinearGradient(colors: [Color.white, Color(red: 0.94, green: 0.97, blue: 0.99)], startPoint: .top, endPoint: .bottom)
                                )
                        )
                        .overlay(
                            RoundedRectangle(cornerRadius: 11, style: .continuous)
                                .stroke(isSelected ? Color(red: 0.04, green: 0.48, blue: 0.26) : Color(red: 0.74, green: 0.84, blue: 0.90), lineWidth: 1.5)
                        )
                }
                .buttonStyle(.plain)
            }
        }
    }

    private func colorSwatches(_ hexes: [String], selectedHex: String, onSelect: @escaping (String) -> Void) -> some View {
        LazyVGrid(columns: [GridItem(.adaptive(minimum: 38), spacing: 8)], spacing: 8) {
            ForEach(hexes, id: \.self) { hex in
                let isSelected = selectedHex.lowercased() == hex.lowercased()
                Button {
                    onSelect(hex)
                    store.persist(reloadWidgets: true)
                } label: {
                    Circle()
                        .fill(Color(uiColor: MiiColor.uiColor(hex: hex)))
                        .frame(width: 34, height: 34)
                        .overlay(
                            Circle()
                                .stroke(isSelected ? Color(red: 0.06, green: 0.68, blue: 0.38) : Color.white, lineWidth: isSelected ? 3.5 : 2)
                        )
                        .shadow(color: .black.opacity(0.14), radius: 2, y: 1)
                }
                .buttonStyle(.plain)
            }
        }
    }

    private func labeledSlider(_ title: String, value: Binding<Double>, range: ClosedRange<Double>) -> some View {
        HStack {
            Text(title)
                .font(.system(size: 13, weight: .semibold, design: .rounded))
                .foregroundStyle(Color(red: 0.20, green: 0.30, blue: 0.40))
                .frame(width: 115, alignment: .leading)
            Slider(value: value, in: range)
                .tint(Color(red: 0.08, green: 0.70, blue: 0.40))
        }
        .padding(.horizontal, 12)
        .padding(.vertical, 8)
        .background(Color.white, in: RoundedRectangle(cornerRadius: 10, style: .continuous))
    }

    private func wiiToggle(_ title: String, isOn: Binding<Bool>) -> some View {
        Toggle(title, isOn: isOn)
            .toggleStyle(.button)
            .tint(Color(red: 0.08, green: 0.70, blue: 0.40))
            .font(.system(size: 13, weight: .bold, design: .rounded))
    }
}
