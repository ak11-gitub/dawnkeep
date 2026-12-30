import SwiftUI

struct VisionView: View {
    @Environment(AppModel.self) private var model
    @State private var narrator = Narrator()

    var body: some View {
        @Bindable var model = model
        ScrollView {
            VStack(alignment: .leading, spacing: 32) {
                VisionEditor(text: $model.journal.vision)
                VStack(alignment: .leading, spacing: 12) {
                    Text("Voice").font(.title3.bold())
                    Text(model.journal.hasRecording
                         ? "You'll hear your own recording. Record again if you change the words."
                         : "You'll hear the system voice. Your own voice works better.")
                    if narrator.state == .recording {
                        Button("Stop and save") {
                            narrator.stop()
                            model.journal.hasRecording = true
                        }
                        .buttonStyle(MainButton())
                    } else {
                        Button(model.journal.hasRecording ? "Record again" : "Record my voice") {
                            // The old take is replaced, so stop pointing at it until the new one is saved.
                            model.journal.hasRecording = false
                            narrator.startRecording(to: AppModel.recordingURL)
                        }
                        .buttonStyle(MainButton())
                        if model.journal.hasRecording {
                            Button("Use the system voice") { model.journal.hasRecording = false }.frame(minHeight: 44)
                        }
                    }
                    if let problem = narrator.problem { Text(problem).font(.footnote) }
                }
                VStack(alignment: .leading, spacing: 12) {
                    Text("Affirmations").font(.title3.bold())
                    Text("Read after your vision. Included when the system voice reads; say them yourself when recording.")
                    ForEach(AffirmationPack.all) { pack in
                        Toggle(isOn: Binding(
                            get: { model.journal.packIDs.contains(pack.id) },
                            set: { on in
                                model.journal.packIDs.removeAll { $0 == pack.id }
                                if on { model.journal.packIDs.append(pack.id) }
                            }
                        )) {
                            VStack(alignment: .leading, spacing: 4) {
                                Text(pack.title).font(.headline)
                                Text(pack.lines[0]).font(.subheadline)
                            }
                        }
                    }
                }
            }
            .frame(maxWidth: 560, alignment: .leading)
            .frame(maxWidth: .infinity)
            .padding(24)
        }
        .scrollDismissesKeyboard(.interactively)
        .sky(.day)
        .navigationTitle("My vision")
        .navigationBarTitleDisplayMode(.inline)
        .onDisappear {
            if narrator.state == .recording { model.journal.hasRecording = true }
            narrator.stop()
        }
    }
}
