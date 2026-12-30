import Foundation
import Observation
import UserNotifications

@MainActor
@Observable
final class AppModel {
    var journal: Journal { didSet { save() } }
    var problem: String?
    /// Bumped when the app comes forward so the day can turn over.
    var now = Date()

    private let store: JournalStore
    static let folder = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
    static let recordingURL = folder.appendingPathComponent("vision.m4a")

    init() {
        let url = Self.folder.appendingPathComponent("journal.json")
        store = JournalStore(url: url)
        do {
            journal = try store.load()
        } catch {
            // Keep the unreadable file rather than writing over it.
            let backup = Self.folder.appendingPathComponent("journal-unreadable-\(Int(Date().timeIntervalSince1970)).json")
            try? FileManager.default.moveItem(at: url, to: backup)
            journal = Journal()
            problem = "Your journal could not be read. A copy was kept as \(backup.lastPathComponent)."
        }
        SealState.refresh()
    }

    private func save() {
        do { try store.save(journal) } catch { problem = "Could not save: \(error.localizedDescription)" }
    }

    // MARK: Today

    var clock: RitualClock { RitualClock(lockMinute: journal.settings.lockMinute) }
    var todayKey: String { clock.key(for: now) }
    var weekKey: String { clock.weekKey(for: now) }
    var streak: Int { clock.streak(completed: journal.completedDays, now: now) }
    var isDone: Bool { today.completed }

    var today: DayLog {
        get { journal.days[todayKey] ?? DayLog() }
        set { journal.days[todayKey] = newValue }
    }

    func refresh() {
        now = Date()
        SealState.refresh(now: now)
    }

    func finishMorning(gratitude: String, meditatedSeconds: Int) {
        now = Date()
        var log = today
        log.gratitude = gratitude
        log.meditatedSeconds = meditatedSeconds
        log.completed = true
        today = log
        SealState.openToday(now: now)
    }

    // MARK: Settings

    func setSeal(_ on: Bool) async {
        #if SEAL
        do {
            if on { try await SealSchedule.turnOn(lockMinute: journal.settings.lockMinute) } else { SealSchedule.turnOff() }
            journal.settings.sealEnabled = on
        } catch {
            SealSchedule.turnOff()
            journal.settings.sealEnabled = false
            problem = "App locking could not be turned on: \(error.localizedDescription)"
        }
        #endif
    }

    func setLockMinute(_ minute: Int) {
        guard minute != journal.settings.lockMinute else { return }
        let wasOpen = SealState.isOpen()
        journal.settings.lockMinute = minute
        SealState.lockMinute = minute
        if wasOpen { SealState.openToday() }
        #if SEAL
        if journal.settings.sealEnabled {
            do { try SealSchedule.start(lockMinute: minute) } catch {
                problem = "The new lock time could not be scheduled: \(error.localizedDescription)"
            }
        }
        #endif
        refresh()
    }

    func updateReminder() async {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: ["morning"])
        guard journal.settings.reminderEnabled else { return }
        do {
            guard try await center.requestAuthorization(options: [.alert, .sound]) else {
                journal.settings.reminderEnabled = false
                problem = "Notifications are off for Dawnkeep. You can allow them in iOS Settings."
                return
            }
            let content = UNMutableNotificationContent()
            content.title = "Good morning"
            content.body = "Your own words first."
            content.sound = .default
            let minute = journal.settings.reminderMinute
            let trigger = UNCalendarNotificationTrigger(
                dateMatching: DateComponents(hour: minute / 60, minute: minute % 60), repeats: true)
            try await center.add(UNNotificationRequest(identifier: "morning", content: content, trigger: trigger))
        } catch {
            problem = "The reminder could not be set: \(error.localizedDescription)"
        }
    }
}
