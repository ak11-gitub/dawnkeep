import Foundation

/// A "ritual day" starts at the lock time (4:00 by default), not at midnight.
/// Finishing at 1 a.m. therefore counts for the evening before.
struct RitualClock {
    var lockMinute: Int
    var calendar: Calendar = .current

    /// Calendar date on which the current ritual day began.
    func dayStart(for date: Date) -> Date {
        let parts = calendar.dateComponents([.hour, .minute], from: date)
        let minute = (parts.hour ?? 0) * 60 + (parts.minute ?? 0)
        let midnight = calendar.startOfDay(for: date)
        guard minute < lockMinute else { return midnight }
        return calendar.date(byAdding: .day, value: -1, to: midnight) ?? midnight
    }

    /// Stable key such as "2027-01-01".
    func key(for date: Date) -> String { Self.format(dayStart(for: date), calendar) }

    func isOpen(openedDay: String?, at date: Date) -> Bool { openedDay == key(for: date) }

    /// Consecutive completed days. Today being unfinished does not break the run.
    func streak(completed: Set<String>, now: Date) -> Int {
        var day = dayStart(for: now)
        if !completed.contains(Self.format(day, calendar)) { day = previous(day) }
        var count = 0
        while completed.contains(Self.format(day, calendar)) {
            count += 1
            day = previous(day)
        }
        return count
    }

    /// The last `count` ritual days, oldest first.
    func recentDays(_ count: Int, now: Date) -> [Date] {
        let today = dayStart(for: now)
        return (0..<count).reversed().compactMap { calendar.date(byAdding: .day, value: -$0, to: today) }
    }

    /// Key for the week containing the ritual day, e.g. "2027-W01".
    func weekKey(for date: Date) -> String {
        var iso = Calendar(identifier: .iso8601)
        iso.timeZone = calendar.timeZone
        let c = iso.dateComponents([.yearForWeekOfYear, .weekOfYear], from: dayStart(for: date))
        return String(format: "%04d-W%02d", c.yearForWeekOfYear ?? 0, c.weekOfYear ?? 0)
    }

    static func format(_ date: Date, _ calendar: Calendar) -> String {
        var gregorian = Calendar(identifier: .gregorian)
        gregorian.timeZone = calendar.timeZone
        let c = gregorian.dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
    }

    private func previous(_ day: Date) -> Date {
        calendar.date(byAdding: .day, value: -1, to: day) ?? day.addingTimeInterval(-86_400)
    }
}
