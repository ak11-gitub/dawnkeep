// All the teaching text in one place, so the tour, the guide and the question marks agree.

export const HELP = {
  next: { title: "Next up", text: ["Dawnkeep looks at the time and what you’ve already done, then suggests one thing. Your morning session comes first, then your routine, your priority, any reviews and, from 6 pm, the evening review.", "It’s only a suggestion. Everything else is on this page."] },
  phone: { title: "Your iPhone", text: ["Some of these work straight away. Others use a small shortcut that you make once in Apple’s Shortcuts app, because Apple doesn’t let web apps do those things themselves."] },
  routine: { title: "Morning routine", text: ["A few things to do each morning, such as water, daylight, a stretch and some French. Start it for a guided run with timers, or tick things off yourself.", "It’s separate from the morning session, which is what opens your apps. Do them in either order."] },
  goal: { title: "Your one-year goal", text: ["One goal and one action a week that moves it. The weekly review is a good time to choose the next one."] },
  board: { title: "Vision board", text: ["Up to 12 of your own photos. They appear while you listen to your vision each morning."] },
  run: { title: "Mornings in a row", text: ["Each filled circle is a morning you finished. You need to complete every step for it to count.", "Missing one morning in seven won’t end your run. You can turn that off in Settings."] },
  priority: { title: "Today’s priority", text: ["Pick the one thing that would make today a good day. If you choose it in the evening review, it’ll be waiting here in the morning."] },
  habits: { title: "Habits", text: ["Small things you want to do most days, like a walk or ten pages. Tick them off here. They start fresh each day, and Progress counts the last 30 days."] },
  voice: { title: "Your voice", text: ["Read your vision aloud once and you’ll hear yourself every morning. The recording stays on this phone.", "If you change the words, record it again."] },
  affirmations: { title: "Affirmations", text: ["Short lines read after your vision. Write your own, or add a collection.", "If you use your own recording, say them yourself while you record."] },
  words: { title: "1. Most-used words", text: ["Start with the words people say most, in order. In film and TV subtitles, the first hundred make up about half of everything said.", "Learn ten, practise them, and they come back just before you’d forget them."] },
  listening: { title: "2. Listen and follow", text: ["Once you know some words, listen to things you can mostly follow. You pick up grammar by meeting it again and again, without studying rules.", "Each story is a little harder than the last. It’s fine to miss words."] },
  subjects: { title: "Subjects", text: ["Short lessons. French and Spanish start from zero, and the school subjects are at about Year 9 to 10 level. Legal Studies uses Australian and Victorian law. Read three points, then practise.", "Questions you get right come back after longer and longer gaps. Ones you miss come back tomorrow. Testing yourself like this works better than rereading.", "Use it alongside your textbook and teacher, not instead of them."] },
  learned: { title: "Learning, last 30 days", text: ["A lesson has stuck once you’ve answered its questions correctly several times over a few weeks. Screen time is what you’ve entered yourself."] },
  mood: { title: "Mood, last 30 days", text: ["Taller bars are better days, from Rough to Great. A flat line means you didn’t pick a mood that day.", "After enough days, you’ll see how your mood compares on days with and without your morning."] },
  habitCount: { title: "Habits, last 30 days", text: ["How many of the last 30 days you ticked each habit."] },
  trouble: [
    { title: "“The shortcut could not be found”", text: "The name has to match exactly: Dawnkeep Unlock, with a capital D and U and one space." },
    { title: "It ran, but my apps are still locked", text: "Open Foqos and check that “disable background stops” and strict unlock are off for Morning. Then check that the shortcut stops Morning, not another profile." },
    { title: "Nothing was locked to begin with", text: "Go back to step 3 and tap the play button in that automation. Your apps should lock straight away." },
    { title: "I need my apps right now", text: "Open Foqos and stop the Morning profile there." },
  ],
};

export const GUIDE = [
  ["Your morning", [
    { title: "What happens when I tap Begin?", text: ["You write one thing you’re grateful for, listen to your vision, sit quietly until the timer ends, then answer five quick questions. Your morning is then marked as done.", "You can turn steps off or change the length in Settings."] },
    { title: "Can I stop halfway?", text: "Yes. Tap Leave for now. What you wrote is kept once you move past that step, but the morning won’t count until you finish." },
    { title: "What should I do during stillness?", text: "Pray, meditate or just breathe. If you’d like a guide, choose a breathing pattern in Settings and follow the circle: it grows as you breathe in and shrinks as you breathe out." },
    { title: "Why does a new day start at 4:00?", text: "So a late night still counts as the same day. Set it to the time your apps lock, so the two match." },
  ]],
  ["The rest of the day", [HELP.routine, HELP.priority, HELP.habits, HELP.goal,
    { title: "Evening review", text: "What went well, what’s still on your mind, and tomorrow’s priority. It takes a few minutes." },
    { title: "Open loops", text: "Unfinished things that keep coming back to you. Give each one a next step, or let it go." },
    { title: "Weekly review", text: "Look back at the week, write down your wins, then choose next week’s one action." },
    { title: "Think it through", text: ["Five questions that take you from a problem to a next step. There’s no AI, so nothing you write leaves your phone.", "It isn’t a substitute for talking to someone. If things feel heavy, reach out to a person you trust or a professional."] },
    { title: "Letter to future you", text: "Write a letter and seal it for a month, six months or a year. It appears on Today when the day arrives." },
    { title: "Take a minute", text: "A breathing break of 1 to 10 minutes, whenever you want one. The time adds to your still minutes, but it doesn’t count as a morning." }]],
  ["Learning", [HELP.subjects, HELP.words, HELP.listening,
    { title: "Why questions before my apps open?", text: "It’s a small swap: a minute of practice in the moment you’d usually start scrolling. Turn it off in Settings if you’d rather not." },
    { title: "Your screen time", text: "See where the time on your phone goes, how it changes from week to week, and how many lessons would have fitted. Connect it with a small shortcut, or enter the total yourself." },
    { title: "My cards", text: "Make your own flashcards for any subject, or paste a set exported from Quizlet or Anki. They join your daily reviews." },
    { title: "Focus", text: "A timer for one task. It logs your minutes in Progress and keeps running if your phone locks." }]],
  ["Your iPhone", [HELP.phone,
    { title: "Can Siri do these?", text: "Yes. Say “Hey Siri” and the shortcut’s name, such as “Dawnkeep Timer”." },
    { title: "What does the weather share?", text: "Your location, rounded to about 10 km, goes to Open-Meteo to fetch a forecast. They don’t get your name or anything you write. It’s off until you turn it on." },
    { title: "What does the number on the icon mean?", text: "How many things you still have to do today. It updates when you leave Dawnkeep, so in the morning it still shows last night’s number until you open the app." }]],
  ["Your words", [HELP.board, HELP.voice, HELP.affirmations,
    { title: "Where is my journal kept?", text: "Only on this phone. Nobody else can see it, and Dawnkeep can’t recover it if you delete the app. Save a backup in Settings now and then." }]],
  ["Looking back", [HELP.run, HELP.mood,
    { title: "Can I fix an old entry?", text: "Yes. Open it from Journal, or tap its date in Progress, then type. Changes save as you go." }]],
];

export const TOUR = [
  { target: "#session", title: "This card shows what’s next", body: "In the morning it’s your session: tap Begin and follow the steps. After that it suggests one thing at a time." },
  { target: "#tools", title: "Quick tools", body: "Start a timer, write down a thought, take a breath, or connect Dawnkeep to the rest of your iPhone." },
  { target: "#focus", title: "Choose one thing", body: "Set a single priority for today. Habits, your one-year goal and your reviews are further down." },
  { target: "#routine", title: "Your morning routine", body: "A short list of good things to do, with timers. Tap it to start or choose your own." },
  { target: "#run", title: "See your mornings add up", body: "Each finished morning fills a circle. Tap any question mark for a short explanation." },
  { target: '[data-tab="learn"]', title: "Learn", body: "Five-minute lessons, quick reviews, your own cards and a focus timer." },
  { target: '[data-tab="vision"]', title: "Vision", body: "Edit the words you hear, record them in your own voice, and add affirmations." },
  { target: '[data-tab="journal"]', title: "Journal", body: "Everything you write is kept here, and you can search it." },
  { target: '[data-tab="progress"]', title: "Progress", body: "Your calendar, mood and habits over time." },
];

/** Small shortcuts you make once. The app runs them by name, so the names must match. */
export const SHORTCUTS = [
  { id: "timer", name: "Dawnkeep Timer", icon: "focus", title: "Real iPhone timer", about: "Your focus timer rings even when the phone is locked", test: "1",
    steps: ["Tap Create a shortcut below, then search for Start Timer and add it.", "Tap the number, then choose Shortcut Input. Leave the unit as minutes.", "Name it exactly: Dawnkeep Timer"], after: "A one-minute timer should start in Clock.", ready: "When you start Focus, you’ll see a button that also sets the iPhone timer." },
  { id: "remind", name: "Dawnkeep Remind", icon: "bell", title: "Add to Reminders", about: "Send your priority or an open loop to Apple’s Reminders", test: "Test from Dawnkeep",
    steps: ["Tap Create a shortcut below, then search for Add New Reminder and add it.", "Tap the Reminder text, then choose Shortcut Input.", "Name it exactly: Dawnkeep Remind"], after: "Open Reminders. You should see “Test from Dawnkeep”.", ready: "Look for Add to Reminders under your priority (Remind me) and in Open loops." },
  { id: "steps", name: "Dawnkeep Steps", icon: "steps", title: "Steps from Health", about: "Bring today’s step count into your progress",
    steps: ["Tap Create a shortcut below, then add Find Health Samples. Set Type to Steps and Start Date to is today.", "Add Calculate Statistics and set it to Sum.", "Add Copy to Clipboard.", "Name it exactly: Dawnkeep Steps"], after: "Allow access to Health if asked. Then come back and tap Paste my steps.", ready: "You can update your steps here, or from the evening review." },
  { id: "screen", name: "Dawnkeep Screen Time", icon: "phone", title: "Screen Time", about: "Bring in your daily total and most-used apps. Needs iOS 26 or later",
    steps: ["Tap Create a shortcut below, then add Get App & Website Activity. Set it to yesterday, or to today if that’s all it offers.", "Add Text. Tap in the box, choose the activity from the step above, then tap it again and pick Description.", "Add Copy to Clipboard.", "Name it exactly: Dawnkeep Screen Time"], after: "Allow access if asked. Then come back and tap Paste my screen time.", ready: "You’ll find it in Learn, under Your screen time. Update it once a day." },
  { id: "wind", name: "Dawnkeep Wind Down", icon: "evening", title: "Wind down in one tap", about: "Dim the screen and silence your phone at night",
    steps: ["Tap Create a shortcut below, then add Set Focus. Choose Sleep or Do Not Disturb, and turn it on.", "Add Set Brightness and drag it low.", "Add anything else you like, such as Set Volume.", "Name it exactly: Dawnkeep Wind Down"], after: "Your screen should dim. You can undo it in Control Centre.", ready: "You’ll find it at the end of the evening review." },
];

export const NUDGE = ["In Shortcuts, open Automation and tap +. On some newer versions of iOS, make a new shortcut first, then tap Edit and Automation.", "Choose Time of Day and pick a time, such as 9:00 pm. Repeat it daily and let it run without asking.", "Add Show Notification and type: Time for your evening review."];

export const LOCK = [
  { title: "Get Foqos", steps: ["Install Foqos from the App Store. It’s free.", "Open it and allow Screen Time access."], note: "Foqos does the locking. Dawnkeep tells it when to stop.", href: "https://www.foqos.app", action: "Get Foqos" },
  { title: "Choose what gets locked", steps: ["In Foqos, create a profile named Morning.", "Choose the Manual strategy.", "Select the apps that distract you, then save."], note: "Leave out Safari, Shortcuts, Phone, Maps and anything you may need in a hurry.", href: "foqos://", action: "Open Foqos" },
  { title: "Lock them each morning", steps: ["In Shortcuts, open Automation and tap +.", "Choose Time of Day, set your time, and repeat it every day.", "Let it run without asking.", "Add the action Start Foqos Profile and choose Morning. Leave the duration empty."], note: "Use the same time for “New day starts at” in Dawnkeep’s settings.", href: "shortcuts://", action: "Open Shortcuts" },
  { title: "Make the unlock shortcut", steps: ["In Shortcuts, tap + to create a new shortcut, not an automation.", "Add the action Stop Foqos Profile and choose Morning.", "Name it exactly: Dawnkeep Unlock"], href: "shortcuts://create-shortcut", action: "Create a shortcut" },
  { title: "Test it", steps: ["In Shortcuts, open your automation and tap play. Your apps should lock.", "Come back here and tap Test the unlock. They should open again."], note: "If your iPhone asks for permission, tap Allow.", href: "test", action: "Test the unlock" },
];
