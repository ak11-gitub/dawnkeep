import SwiftUI
#if SEAL
import FamilyControls
#endif

struct SettingsView: View {
    @Environment(AppModel.self) private var model
    @State private var confirmSkip = false
    #if SEAL
    @State private var picking = false
    @State private var selection = SealState.selection
    #endif

    var body: some View {
        @Bindable var model = model
        Form {
            Section {
                #if SEAL
                Toggle("Lock apps each morning", isOn: Binding(
                    get: { model.journal.settings.sealEnabled },
                    set: { on in Task { await model.setSeal(on) } }
                ))
                if model.journal.settings.sealEnabled {
                    Button("Choose apps") { picking = true }
                }
                #else
                NavigationLink("Set up the lock with Shortcuts") { ShortcutGuide() }
                #endif
                DatePicker("Locks at", selection: time(model.journal.settings.lockMinute) { model.setLockMinute($0) },
                           displayedComponents: .hourAndMinute)
                if !model.isDone {
                    Button("Skip this morning") { confirmSkip = true }
                }
            } header: { Text("Lock") } footer: {
                Text("Turning the lock on takes effect from the next lock time. Leave out phone, maps and anything you may need in a hurry.")
            }
            Section("Ritual") {
                Stepper("Stillness: \(model.journal.settings.meditationMinutes) min",
                        value: $model.journal.settings.meditationMinutes, in: 1...60)
                Toggle("Morning reminder", isOn: Binding(
                    get: { model.journal.settings.reminderEnabled },
                    set: { model.journal.settings.reminderEnabled = $0; Task { await model.updateReminder() } }
                ))
                if model.journal.settings.reminderEnabled {
                    DatePicker("Remind me at", selection: time(model.journal.settings.reminderMinute) {
                        model.journal.settings.reminderMinute = $0
                        Task { await model.updateReminder() }
                    }, displayedComponents: .hourAndMinute)
                }
            }
            Section("Your data") {
                ShareLink("Export my journal", item: AppModel.folder.appendingPathComponent("journal.json"))
                Text("Everything stays on this device. There is no account, server or tracking. If your language has no on-device dictation, iOS sends the audio to Apple to transcribe it.")
                    .font(.footnote)
            }
        }
        .navigationTitle("Settings")
        .navigationBarTitleDisplayMode(.inline)
        .confirmationDialog("Open your apps without the ritual?", isPresented: $confirmSkip, titleVisibility: .visible) {
            Button("Skip this morning") { SealState.openToday() }
        } message: { Text("This morning won't count towards your run.") }
        #if SEAL
        .familyActivityPicker(isPresented: $picking, selection: $selection)
        .onChange(of: selection) { _, new in
            SealState.selection = new
            SealState.refresh()
        }
        #endif
    }

    private func time(_ minute: Int, set: @escaping (Int) -> Void) -> Binding<Date> {
        Binding(
            get: { Calendar.current.date(bySettingHour: minute / 60, minute: minute % 60, second: 0, of: Date()) ?? Date() },
            set: {
                let parts = Calendar.current.dateComponents([.hour, .minute], from: $0)
                set((parts.hour ?? 0) * 60 + (parts.minute ?? 0))
            }
        )
    }
}

#if !SEAL
struct ShortcutGuide: View {
    var body: some View {
        List {
            Section {
                Text("1. Open Shortcuts, tap Automation, then +.")
                Text("2. Pick App. Choose the apps that distract you, keep “Is Opened”, and select Run Immediately.")
                Text("3. Make a new blank automation and add the Dawnkeep action “Is My Morning Done?”.")
                Text("4. Add an If action: if the result is false.")
                Text("5. Inside it, add Open App and choose Dawnkeep.")
            } footer: {
                Text("Opening one of those apps will bring you here until your ritual is done. It's a nudge, not a hard lock: a true lock needs Apple's paid developer account.")
            }
        }
        .navigationTitle("Shortcuts lock")
        .navigationBarTitleDisplayMode(.inline)
    }
}
#endif
