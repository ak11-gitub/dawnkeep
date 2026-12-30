import AudioToolbox
import Combine
import SwiftUI

/// Gratitude, then listening, then stillness. Finishing opens the apps.
struct RitualView: View {
    private enum Step { case gratitude, listen, sit, done }

    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var step = Step.gratitude
    @State private var gratitude = ""
    @State private var narrator = Narrator()

    private var seconds: Int { model.journal.settings.meditationMinutes * 60 }

    var body: some View {
        VStack(alignment: .leading, spacing: 24) {
            switch step {
            case .gratitude:
                Text("What are you grateful for?").font(.system(.largeTitle, design: .serif))
                SpokenField(text: $gratitude, placeholder: "One thing is enough")
                Spacer()
                Button("Next") { step = .listen }
                    .buttonStyle(MainButton())
                    .disabled(gratitude.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
            case .listen:
                ScrollView {
                    Text(model.journal.script)
                        .font(.system(.title2, design: .serif))
                        .lineSpacing(8)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
                ProgressView(value: narrator.progress).accessibilityLabel("Listening")
                if let problem = narrator.problem { Text(problem).font(.footnote) }
                listenButton
            case .sit:
                Stillness(total: seconds) {
                    model.finishMorning(gratitude: gratitude, meditatedSeconds: seconds)
                    step = .done
                }
            case .done:
                Spacer()
                Text("The day is yours.").font(.system(.largeTitle, design: .serif))
                Text(model.journal.settings.sealEnabled ? "Your apps are open until tomorrow." : "See you tomorrow.")
                Spacer()
                Button("Finish") { dismiss() }.buttonStyle(MainButton())
            }
            if step != .done { Button("Leave for now") { dismiss() }.frame(minHeight: 44) }
        }
        .frame(maxWidth: 560)
        .padding(24)
        .sky(sky)
        .onAppear { UIApplication.shared.isIdleTimerDisabled = true }
        .onDisappear {
            UIApplication.shared.isIdleTimerDisabled = false
            narrator.stop()
        }
    }

    private var sky: Sky {
        switch step {
        case .gratitude: .night
        case .listen: .first
        case .sit: .dawn
        case .done: .day
        }
    }

    @ViewBuilder private var listenButton: some View {
        switch narrator.state {
        case .idle, .recording:
            Button("Listen") {
                narrator.problem = nil
                narrator.play(script: model.journal.script,
                              recording: model.journal.hasRecording ? AppModel.recordingURL : nil)
            }
            .buttonStyle(MainButton())
            // A damaged recording must never leave someone locked out.
            if narrator.problem != nil {
                Button("I've read it instead") { step = .sit }.frame(minHeight: 44)
            }
        case .playing: Button("Pause") { narrator.togglePause() }.buttonStyle(MainButton())
        case .paused: Button("Continue") { narrator.togglePause() }.buttonStyle(MainButton())
        case .finished: Button("Next") { step = .sit }.buttonStyle(MainButton())
        }
    }
}

/// Counts only time spent with this screen in front.
private struct Stillness: View {
    let total: Int
    let onFinish: () -> Void

    @Environment(\.scenePhase) private var phase
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.sky) private var sky
    @State private var elapsed = 0.0
    @State private var last: Date?
    @State private var finished = false
    @State private var wide = false
    private let tick = Timer.publish(every: 0.5, on: .main, in: .common).autoconnect()

    var body: some View {
        VStack(spacing: 32) {
            Spacer()
            Circle()
                .fill(sky.accent.opacity(0.85))
                .frame(width: 180, height: 180)
                .scaleEffect(reduceMotion ? 1 : (wide ? 1.25 : 0.8))
                .animation(reduceMotion ? nil : .easeInOut(duration: 5).repeatForever(autoreverses: true), value: wide)
                .accessibilityHidden(true)
                .frame(height: 240)
            Text("Pray, meditate, or just breathe.").font(.system(.title3, design: .serif))
            Text(Duration.seconds(max(0, Double(total) - elapsed)), format: .time(pattern: .minuteSecond))
                .font(.title2).monospacedDigit()
            Spacer()
        }
        .frame(maxWidth: .infinity)
        .onAppear { wide = true }
        .onReceive(tick) { now in
            defer { last = now }
            guard phase == .active, let last, !finished else { return }
            // A long gap means the app was suspended; don't count it.
            elapsed += min(now.timeIntervalSince(last), 1)
            if elapsed >= Double(total) {
                finished = true
                AudioServicesPlayAlertSound(1013)
                onFinish()
            }
        }
    }
}
