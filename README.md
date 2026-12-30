# Dawnkeep

A free, open source morning ritual for iPhone. Answer five questions once.
Each morning, say what you're grateful for, hear your own vision, sit still
for a few minutes, then open your apps.

No account, server, tracking or subscription. What you write stays on your phone.

- `docs/`: the web app, with no dependencies or build step. Serve it with `python3 -m http.server -d docs`.
- `test/`: run with `node --test test/core.test.mjs`.
- `ios/`: a native SwiftUI version with its own app lock. Not yet compiled or tested on a device.

## Real app lock

A web app can't lock other apps. Settings > Set up the lock pairs Dawnkeep with
[Foqos](https://github.com/awaseem/foqos), a free, open source blocker: a daily
Shortcuts automation starts the lock, and finishing the ritual runs a shortcut that stops it.
Dawnkeep is not affiliated with Foqos.

MIT licensed.
