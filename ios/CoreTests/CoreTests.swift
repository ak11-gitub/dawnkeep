import XCTest
@testable import DawnkeepCore

final class CoreTests: XCTestCase {
    private var calendar: Calendar = {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = TimeZone(identifier: "Australia/Melbourne")!
        return c
    }()
    private lazy var clock = RitualClock(lockMinute: 240, calendar: calendar)

    private func at(_ y: Int, _ m: Int, _ d: Int, _ h: Int, _ min: Int = 0) -> Date {
        calendar.date(from: DateComponents(year: y, month: m, day: d, hour: h, minute: min))!
    }

    func testDayTurnsOverAtLockTimeNotMidnight() {
        XCTAssertEqual(clock.key(for: at(2027, 1, 1, 3, 59)), "2026-12-31")
        XCTAssertEqual(clock.key(for: at(2027, 1, 1, 4, 0)), "2027-01-01")
    }

    func testCompletingOpensOnlyUntilNextLock() {
        let done = clock.key(for: at(2027, 1, 1, 7))
        XCTAssertTrue(clock.isOpen(openedDay: done, at: at(2027, 1, 1, 23)))
        XCTAssertTrue(clock.isOpen(openedDay: done, at: at(2027, 1, 2, 3, 59)))
        XCTAssertFalse(clock.isOpen(openedDay: done, at: at(2027, 1, 2, 4)))
        XCTAssertFalse(clock.isOpen(openedDay: nil, at: at(2027, 1, 1, 7)))
    }

    func testMidnightLock() {
        let midnight = RitualClock(lockMinute: 0, calendar: calendar)
        XCTAssertEqual(midnight.key(for: at(2027, 1, 1, 0)), "2027-01-01")
    }

    func testStreak() {
        let now = at(2027, 1, 4, 9)
        XCTAssertEqual(clock.streak(completed: [], now: now), 0)
        XCTAssertEqual(clock.streak(completed: ["2027-01-03", "2027-01-02"], now: now), 2)
        XCTAssertEqual(clock.streak(completed: ["2027-01-04", "2027-01-03"], now: now), 2)
        XCTAssertEqual(clock.streak(completed: ["2027-01-02"], now: now), 0)
    }

    func testStreakAcrossDaylightSavingChange() {
        // Melbourne clocks go back on 4 April 2027.
        let days: Set<String> = ["2027-04-03", "2027-04-04", "2027-04-05"]
        XCTAssertEqual(clock.streak(completed: days, now: at(2027, 4, 5, 8)), 3)
    }

    func testWeekKeyFollowsRitualDay() {
        // Monday 3 a.m. still belongs to Sunday's week.
        XCTAssertEqual(clock.weekKey(for: at(2027, 1, 11, 3)), "2027-W01")
        XCTAssertEqual(clock.weekKey(for: at(2027, 1, 11, 5)), "2027-W02")
    }

    func testRecentDays() {
        let days = clock.recentDays(7, now: at(2027, 1, 4, 9)).map { RitualClock.format($0, calendar) }
        XCTAssertEqual(days.first, "2026-12-29")
        XCTAssertEqual(days.last, "2027-01-04")
    }

    func testVisionTidiesDictationAndSkipsBlanks() {
        let text = VisionWriter.compose(["my  family\n", "", "a small studio!", "  ", ""])
        XCTAssertEqual(text, "This is what matters most to me. My family.\n\nThis is what I am building. A small studio!")
        XCTAssertEqual(VisionWriter.compose(["", " "]), "")
    }

    func testScriptAddsChosenPacks() {
        var journal = Journal()
        journal.vision = "V."
        XCTAssertEqual(journal.script, "V.")
        journal.packIDs = ["calm"]
        XCTAssertTrue(journal.script.contains("I can put this down for a while."))
    }

    func testStoreRoundTripAndCorruptFile() throws {
        let url = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: url) }
        let store = JournalStore(url: url)
        XCTAssertEqual(try store.load(), Journal())
        var journal = Journal()
        journal.vision = "Hello"
        journal.days["2027-01-01"] = DayLog(gratitude: "Rain", completed: true)
        try store.save(journal)
        XCTAssertEqual(try store.load(), journal)
        try Data("nope".utf8).write(to: url)
        XCTAssertThrowsError(try store.load())
    }
}
