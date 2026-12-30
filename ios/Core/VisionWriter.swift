import Foundation

/// Turns five spoken answers into one passage. Runs offline, with no model.
enum VisionWriter {
    struct Question {
        let prompt: String
        let hint: String
        let lead: String
    }

    static let questions = [
        Question(prompt: "What matters most to you?",
                 hint: "People, principles, anything you would protect.",
                 lead: "This is what matters most to me."),
        Question(prompt: "How do you want your days to feel?",
                 hint: "Describe an ordinary Tuesday a year from now.",
                 lead: "This is how I live."),
        Question(prompt: "What do you want to make or build?",
                 hint: "Work, a home, a body, a body of work.",
                 lead: "This is what I am building."),
        Question(prompt: "How do you want people to know you?",
                 hint: "What would they say when you leave the room?",
                 lead: "This is how people know me."),
        Question(prompt: "What will be true a year from today?",
                 hint: "One goal. Be specific enough to check.",
                 lead: "A year from now, this is true."),
    ]

    static func compose(_ answers: [String]) -> String {
        zip(questions, answers).compactMap { question, answer in
            let text = tidy(answer)
            return text.isEmpty ? nil : question.lead + " " + text
        }.joined(separator: "\n\n")
    }

    /// Dictation often arrives without a capital or a full stop.
    static func tidy(_ raw: String) -> String {
        let text = raw.split(whereSeparator: \.isWhitespace).joined(separator: " ")
        guard let first = text.first, let last = text.last else { return "" }
        let capped = first.uppercased() + text.dropFirst()
        return ".!?…\"”".contains(last) ? capped : capped + "."
    }
}
