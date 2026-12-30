import SwiftUI

struct TodayView: View {
    @Environment(AppModel.self) private var model
    @State private var inRitual = false
    @State private var newAction = ""

    var body: some View {
        @Bindable var model = model
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 32) {
                    header
                    week
                    action
                    if model.isDone {
                        VStack(alignment: .leading, spacing: 10) {
                            Text("Tonight").font(.title3.bold())
                            SpokenField(text: $model.today.reflection, placeholder: "What stayed with you today?")
                        }
                    }
                }
                .frame(maxWidth: 560, alignment: .leading)
                .frame(maxWidth: .infinity)
                .padding(24)
            }
            .scrollDismissesKeyboard(.interactively)
            .sky(model.isDone ? .day : .night)
            .toolbarBackground(.hidden, for: .navigationBar)
            .toolbar {
                ToolbarItemGroup(placement: .topBarTrailing) {
                    NavigationLink { VisionView() } label: { Label("My vision", systemImage: "text.quote") }
                    NavigationLink { SettingsView() } label: { Label("Settings", systemImage: "gearshape") }
                }
            }
        }
        .fullScreenCover(isPresented: $inRitual) { RitualView() }
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text(model.isDone ? "The day is yours." : "Your words first.")
                .font(.system(.largeTitle, design: .serif))
            if model.isDone {
                if !model.today.gratitude.isEmpty { Text("Grateful for: \(model.today.gratitude)") }
            } else {
                Text("Gratitude, your vision, then \(model.journal.settings.meditationMinutes) min of stillness.")
                Button("Begin") { inRitual = true }.buttonStyle(MainButton())
            }
        }
    }

    private var week: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(model.streak == 1 ? "1 morning in a row" : "\(model.streak) mornings in a row")
                .font(.title3.bold())
            HStack {
                ForEach(model.clock.recentDays(7, now: model.now), id: \.self) { day in
                    let done = model.journal.completedDays.contains(RitualClock.format(day, .current))
                    VStack(spacing: 6) {
                        Image(systemName: done ? "sun.max.fill" : "circle").font(.title3)
                        Text(day, format: .dateTime.weekday(.narrow)).font(.caption)
                    }
                    .frame(maxWidth: .infinity)
                    .accessibilityElement(children: .ignore)
                    .accessibilityLabel(Text(day, format: .dateTime.weekday(.wide)))
                    .accessibilityValue(done ? "Done" : "Not done")
                }
            }
        }
    }

    @ViewBuilder private var action: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("This week's one action").font(.title3.bold())
            if let current = model.journal.weeklyActions[model.weekKey] {
                Button {
                    model.journal.weeklyActions[model.weekKey]?.done.toggle()
                } label: {
                    HStack(alignment: .firstTextBaseline) {
                        Image(systemName: current.done ? "checkmark.circle.fill" : "circle")
                        Text(current.text).strikethrough(current.done).multilineTextAlignment(.leading)
                    }
                    .frame(minHeight: 44)
                }
                .buttonStyle(.plain)
                .accessibilityValue(current.done ? "Done" : "Not done")
                .contextMenu {
                    Button("Change it", systemImage: "pencil") {
                        newAction = current.text
                        model.journal.weeklyActions[model.weekKey] = nil
                    }
                }
            } else {
                TextField("The step that moves your year", text: $newAction)
                    .submitLabel(.done)
                    .frame(minHeight: 44)
                    .onSubmit {
                        let text = newAction.trimmingCharacters(in: .whitespacesAndNewlines)
                        guard !text.isEmpty else { return }
                        model.journal.weeklyActions[model.weekKey] = WeeklyAction(text: text)
                        newAction = ""
                    }
            }
        }
    }
}
