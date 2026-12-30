import Foundation
#if SEAL
import FamilyControls
import ManagedSettings
#endif

/// State shared by the app and its background extension through an App Group.
enum SealState {
    static let defaults: UserDefaults = {
        #if SEAL
        if let group = Bundle.main.object(forInfoDictionaryKey: "AppGroupID") as? String,
           let shared = UserDefaults(suiteName: group) { return shared }
        #endif
        return .standard
    }()

    static var enabled: Bool {
        get { defaults.bool(forKey: "enabled") }
        set { defaults.set(newValue, forKey: "enabled") }
    }

    static var lockMinute: Int {
        get { defaults.object(forKey: "lockMinute") as? Int ?? 240 }
        set { defaults.set(newValue, forKey: "lockMinute") }
    }

    /// The ritual day for which apps are open.
    static var openedDay: String? {
        get { defaults.string(forKey: "openedDay") }
        set { defaults.set(newValue, forKey: "openedDay") }
    }

    static func isOpen(now: Date = Date()) -> Bool {
        RitualClock(lockMinute: lockMinute).isOpen(openedDay: openedDay, at: now)
    }

    static func openToday(now: Date = Date()) {
        openedDay = RitualClock(lockMinute: lockMinute).key(for: now)
        refresh(now: now)
    }

    #if SEAL
    private static let store = ManagedSettingsStore()

    static var selection: FamilyActivitySelection {
        get {
            guard let data = defaults.data(forKey: "selection"),
                  let value = try? JSONDecoder().decode(FamilyActivitySelection.self, from: data)
            else { return FamilyActivitySelection() }
            return value
        }
        set { defaults.set(try? JSONEncoder().encode(newValue), forKey: "selection") }
    }

    /// Puts the lock up or takes it down to match the current state.
    static func refresh(now: Date = Date()) {
        guard enabled, !isOpen(now: now) else {
            store.shield.applications = nil
            store.shield.applicationCategories = nil
            store.shield.webDomains = nil
            return
        }
        let chosen = selection
        store.shield.applications = chosen.applicationTokens.isEmpty ? nil : chosen.applicationTokens
        store.shield.applicationCategories = chosen.categoryTokens.isEmpty ? nil : .specific(chosen.categoryTokens)
        store.shield.webDomains = chosen.webDomainTokens.isEmpty ? nil : chosen.webDomainTokens
    }
    #else
    static func refresh(now: Date = Date()) {}
    #endif
}
