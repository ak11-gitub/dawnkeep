# Dawnkeep

A free, open source morning ritual for iPhone. Answer five questions once.
Each morning, say what you're grateful for, hear your own vision, sit still
for a few minutes, then open your apps.

No account, server, tracking or subscription. What you write stays on your phone.

Also included: guided breathing, generated background sounds and interval bells,
a daily priority, unlimited habits, an evening review, mood, a searchable journal,
progress, your own affirmations, 31 short lessons with spaced review (maths, science,
English, Australian legal studies and life skills), your own flashcards, a focus timer, and backup or plain-text export. A guided tour and a
short help guide explain every part. Light and dark.

- `docs/`: the web app, with no dependencies or build step. Serve it with `python3 -m http.server -d docs`.
- `test/`: run with `node --test test/*.test.mjs`.
- `ios/`: a simpler native SwiftUI version with its own app lock. It compiles, but hasn't been tested on a device and doesn't have the extras above.

## Real app lock

A web app can't lock other apps. Settings > Set up the lock pairs Dawnkeep with
[Foqos](https://github.com/awaseem/foqos), a free, open source blocker: a daily
Shortcuts automation starts the lock, and finishing the ritual runs a shortcut that stops it.
Dawnkeep is not affiliated with Foqos.

MIT licensed.
