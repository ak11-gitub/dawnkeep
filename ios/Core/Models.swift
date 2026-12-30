import Foundation

struct Journal: Codable, Equatable {
    var answers: [String] = Array(repeating: "", count: VisionWriter.questions.count)
    var vision = ""
    /// Separate from `vision`, so clearing the text to retype it does not restart onboarding.
    var onboarded = false
    var packIDs: [String] = []
    /// True when the user has recorded the vision in their own voice.
    var hasRecording = false
    var days: [String: DayLog] = [:]
    var weeklyActions: [String: WeeklyAction] = [:]
    var settings = Preferences()

    var completedDays: Set<String> { Set(days.filter { $0.value.completed }.keys) }

    /// What is read aloud: the vision, then any chosen affirmation packs.
    var script: String {
        let lines = AffirmationPack.all.filter { packIDs.contains($0.id) }.flatMap(\.lines)
        return ([vision] + lines).joined(separator: "\n\n")
    }
}

struct DayLog: Codable, Equatable {
    var gratitude = ""
    var meditatedSeconds = 0
    var reflection = ""
    var completed = false
}

struct WeeklyAction: Codable, Equatable {
    var text: String
    var done = false
}

struct Preferences: Codable, Equatable {
    var lockMinute = 4 * 60
    var meditationMinutes = 5
    var sealEnabled = false
    var reminderEnabled = false
    var reminderMinute = 7 * 60
}

struct AffirmationPack: Identifiable {
    let id: String
    let title: String
    let lines: [String]

    static let all = [
        AffirmationPack(id: "confidence", title: "Confidence", lines: [
            "I trust the work I have already put in.",
            "I can be nervous and still go first.",
            "I say what I mean, plainly and kindly.",
        ]),
        AffirmationPack(id: "body", title: "Strength", lines: [
            "I move today because my body is worth looking after.",
            "Showing up counts, even on the slow days.",
            "I rest on purpose, and I come back.",
        ]),
        AffirmationPack(id: "money", title: "Money", lines: [
            "I make money by being useful.",
            "I look at my numbers without flinching.",
            "I choose the patient option.",
        ]),
        AffirmationPack(id: "calm", title: "Calm", lines: [
            "I do one thing, then the next thing.",
            "Not everything that arrives needs an answer now.",
            "I can put this down for a while.",
        ]),
    ]
}
