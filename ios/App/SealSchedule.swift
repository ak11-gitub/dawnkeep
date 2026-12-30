#if SEAL
import DeviceActivity
import FamilyControls
import Foundation

/// Asks permission and tells iOS when to wake the background extension.
enum SealSchedule {
    private static let name = DeviceActivityName("morning")

    static func turnOn(lockMinute: Int) async throws {
        try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
        SealState.lockMinute = lockMinute
        // Starting mid-day must not lock the phone on the spot: begin tomorrow.
        SealState.openToday()
        SealState.enabled = true
        try start(lockMinute: lockMinute)
        SealState.refresh()
    }

    static func turnOff() {
        DeviceActivityCenter().stopMonitoring([name])
        SealState.enabled = false
        SealState.refresh()
    }

    static func start(lockMinute: Int) throws {
        let end = (lockMinute + 1439) % 1440
        let schedule = DeviceActivitySchedule(
            intervalStart: DateComponents(hour: lockMinute / 60, minute: lockMinute % 60),
            intervalEnd: DateComponents(hour: end / 60, minute: end % 60),
            repeats: true
        )
        let center = DeviceActivityCenter()
        center.stopMonitoring([name])
        try center.startMonitoring(name, during: schedule)
    }
}
#endif
