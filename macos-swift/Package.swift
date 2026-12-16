// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "DeskMiiMac",
    platforms: [
        .macOS(.v13)
    ],
    products: [
        .executable(name: "DeskMiiMac", targets: ["DeskMiiMac"])
    ],
    targets: [
        .executableTarget(
            name: "DeskMiiMac",
            path: "Sources",
            linkerSettings: [
                .linkedFramework("AppKit"),
                .linkedFramework("SwiftUI"),
                .linkedFramework("CoreGraphics"),
                .linkedFramework("ApplicationServices")
            ]
        )
    ]
)
