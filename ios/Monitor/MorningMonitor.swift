import DeviceActivity
import Foundation

/// Woken by iOS at the lock time, even when Dawnkeep is not running.
final class MorningMonitor: DeviceActivityMonitor {
    override func intervalDidStart(for activity: DeviceActivityName) {
        super.intervalDidStart(for: activity)
        // iOS may call this a few seconds early, so look slightly ahead.
        SealState.refresh(now: Date().addingTimeInterval(60))
    }
}
