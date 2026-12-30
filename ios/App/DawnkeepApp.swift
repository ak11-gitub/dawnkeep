import SwiftUI

@main
struct DawnkeepApp: App {
    @State private var model = AppModel()
    @Environment(\.scenePhase) private var phase

    var body: some Scene {
        WindowGroup {
            Group {
                if model.journal.onboarded { TodayView() } else { OnboardingView() }
            }
            .environment(model)
            .alert("Something went wrong", isPresented: Binding(
                get: { model.problem != nil }, set: { if !$0 { model.problem = nil } }
            )) {
                Button("OK", role: .cancel) {}
            } message: {
                Text(model.problem ?? "")
            }
        }
        .onChange(of: phase) { _, new in
            if new == .active { model.refresh() }
        }
    }
}
