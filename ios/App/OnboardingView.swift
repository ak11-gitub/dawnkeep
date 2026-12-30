import SwiftUI

/// Five questions, then a draft of the vision to edit and keep.
struct OnboardingView: View {
    @Environment(AppModel.self) private var model
    @State private var step = 0
    @State private var draft = ""

    private var questions: [VisionWriter.Question] { VisionWriter.questions }

    var body: some View {
        @Bindable var model = model
        ScrollView {
            VStack(alignment: .leading, spacing: 24) {
                if step < questions.count {
                    Text("\(step + 1) of \(questions.count)").font(.subheadline).monospacedDigit()
                    Text(questions[step].prompt).font(.system(.largeTitle, design: .serif))
                    Text(questions[step].hint)
                    SpokenField(text: $model.journal.answers[step], placeholder: "Say it or type it").id(step)
                    Button(step == questions.count - 1 ? "Write my vision" : "Next") {
                        step += 1
                        if step == questions.count { draft = VisionWriter.compose(model.journal.answers) }
                    }
                    .buttonStyle(MainButton())
                    .disabled(VisionWriter.tidy(model.journal.answers[step]).isEmpty)
                } else {
                    Text("Your vision").font(.system(.largeTitle, design: .serif))
                    Text("Change anything that doesn't sound like you. You'll hear this every morning.")
                    VisionEditor(text: $draft)
                    Button("Keep this") {
                        model.journal.vision = draft
                        model.journal.onboarded = true
                    }
                        .buttonStyle(MainButton())
                        .disabled(VisionWriter.tidy(draft).isEmpty)
                }
                if step > 0 { Button("Back") { step -= 1 }.frame(minHeight: 44) }
            }
            .frame(maxWidth: 560, alignment: .leading)
            .frame(maxWidth: .infinity)
            .padding(24)
        }
        .scrollDismissesKeyboard(.interactively)
        .sky(step < 2 ? .night : step < 4 ? .first : step < 5 ? .dawn : .day)
    }
}

struct VisionEditor: View {
    @Binding var text: String
    @State private var working = false
    @State private var problem: String?
    @Environment(\.sky) private var sky

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            TextField("Your vision", text: $text, axis: .vertical)
                .font(.system(.title3, design: .serif))
                .lineSpacing(5)
                .lineLimit(6...)
                .padding(16)
                .background(sky.ink.opacity(0.08), in: RoundedRectangle(cornerRadius: 14))
            if VisionPolisher.isAvailable {
                Button(working ? "Rewriting…" : "Smooth the wording on this device", systemImage: "wand.and.stars") {
                    Task {
                        working = true
                        defer { working = false }
                        do { text = try await VisionPolisher.polish(text) } catch {
                            problem = "The rewrite didn't work, so your text is unchanged."
                        }
                    }
                }
                .frame(minHeight: 44)
                .disabled(working || text.isEmpty)
            }
            if let problem { Text(problem).font(.footnote) }
        }
    }
}
