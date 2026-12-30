// swift-tools-version:5.9
// Only builds the platform-independent logic, so `swift test` works anywhere.
import PackageDescription

let package = Package(
    name: "DawnkeepCore",
    targets: [
        .target(name: "DawnkeepCore", path: "Core"),
        .testTarget(name: "DawnkeepCoreTests", dependencies: ["DawnkeepCore"], path: "CoreTests"),
    ]
)
