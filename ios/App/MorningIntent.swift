import AppIntents

/// Used by a Shortcuts automation to send people here until the ritual is done.
struct MorningDoneIntent: AppIntent {
    static let title: LocalizedStringResource = "Is My Morning Done?"
    static let description = IntentDescription("Returns true once today's ritual is finished.")

    func perform() async throws -> some IntentResult & ReturnsValue<Bool> {
        .result(value: SealState.isOpen())
    }
}

struct DawnkeepShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: MorningDoneIntent(),
            phrases: ["Is my morning done in \(.applicationName)"],
            shortTitle: "Is My Morning Done?",
            systemImageName: "sunrise"
        )
    }
}
