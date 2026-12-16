import SwiftUI

@main
public struct DeskMiiApp: App {
    @StateObject private var store = DeskMiiStore()
    @Environment(\.scenePhase) private var scenePhase

    public init() {}

    public var body: some Scene {
        WindowGroup {
            DeskMiiStageView(store: store)
                .onChange(of: scenePhase) { _, newPhase in
                    switch newPhase {
                    case .active:
                        // Übernimmt alle Aktionen, die direkt über das iPad Homescreen-Widget ausgeführt wurden!
                        store.reloadFromSharedStorage()
                    case .background, .inactive:
                        store.persist(reloadWidgets: true)
                    @unknown default:
                        break
                    }
                }
        }
    }
}
