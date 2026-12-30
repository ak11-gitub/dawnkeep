# Dawnkeep for iPhone (native)

A free, open source morning ritual for iPhone and iPad (iOS 17+). Speak your
goals once. Each morning your distracting apps stay locked until you have said
what you're grateful for, listened to your vision, and sat still for a few minutes.

No account, server, tracking or subscription. Your journal is one JSON file on your device.

## Two builds

| | `Dawnkeep` | `DawnkeepLite` |
|---|---|---|
| Apple account | Paid developer account | Free Apple ID |
| Lock | Real app lock through Screen Time | Shortcuts automation that sends you to Dawnkeep |
| Everything else | Same | Same |

Apple does not allow the Family Controls capability on free accounts.

## Build on a Mac

1. Set `BUNDLE_PREFIX` and `DEVELOPMENT_TEAM` in `Config.xcconfig`.
2. Open `Dawnkeep.xcodeproj`.
3. Pick the `Dawnkeep` or `DawnkeepLite` scheme and run it on your device.

The project is generated from `project.yml`. After adding files or editing it,
run `brew install xcodegen && xcodegen`.

App locking must be tested on a real device.

## Build without a Mac

The included workflow compiles both builds on a
GitHub Mac and attaches `DawnkeepLite-unsigned.ipa` to the run. Install that
with a sideloading tool such as Sideloadly or AltStore. Apps signed with a free
Apple ID need re-signing every 7 days.

## Put it on the App Store

You need the paid account, plus Apple's approval for
[Family Controls distribution](https://developer.apple.com/contact/request/family-controls-distribution),
requested for the app and both extensions.

## Layout

- `Core/`: day, streak and storage logic. `swift test` runs its tests on any platform.
- `App/`: the SwiftUI app.
- `Monitor/`: the extension iOS wakes at the lock time.
- `Shield/`: the screen shown over a locked app.
