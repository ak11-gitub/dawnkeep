# Dawnkeep

A free, open source morning ritual for iPhone. Answer five questions once.
Each morning, say what you're grateful for, hear your own vision, sit still
for a few minutes, then open your apps.

No account, server, tracking or subscription. What you write stays on your phone.
The only outside request is the optional weather forecast: turn it on and your location, rounded to about 10 km, goes to
[Open-Meteo](https://open-meteo.com/) (CC BY 4.0).

Also included: guided breathing, generated background sounds and interval bells,
a guided morning routine with 18 activities, a one-year goal, a photo vision board,
evening and weekly reviews, open loops, letters to your future self, habits, mood, a searchable journal,
progress, your own affirmations, 65 short lessons with spaced review (beginner French and Spanish, maths,
science, English, Australian legal studies and life skills), your own flashcards, a focus timer, and backup or plain-text export. A guided tour and a
short help guide explain every part. Light and dark.

- `docs/`: the web app, with no dependencies or build step. Serve it with `python3 -m http.server -d docs`.
- `test/`: run with `node --test test/*.test.mjs`.
- `ios/`: a simpler native SwiftUI version with its own app lock. It compiles, but hasn't been tested on a device and doesn't have the extras above.

## Languages

French and Spanish are taught in two steps: the 100 most-used words in order, then short stories you listen to and mostly
follow. Word order comes from [FrequencyWords](https://github.com/hermitdave/FrequencyWords) by Hermit Dave, built from
OpenSubtitles 2018 (CC BY-SA 4.0). The phone's own voices read everything aloud.

## iPhone links

Today suggests what to do next from the time and what's already done. Weather, a motion-sensor step counter, the icon badge
and the share sheet need no setup. A real Clock timer, Reminders, Health steps, Screen Time (iOS 26 or later) and a wind-down mode use small shortcuts
you make once, following the steps in the app. The step wording hasn't been checked against every iOS version.

## Real app lock

A web app can't lock other apps. Settings > Set up the lock pairs Dawnkeep with
[Foqos](https://github.com/awaseem/foqos), a free, open source blocker: a daily
Shortcuts automation starts the lock, and finishing the ritual runs a shortcut that stops it.
Dawnkeep is not affiliated with Foqos.

MIT licensed.
