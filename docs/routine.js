// Things to do each morning. `go` opens something in the app; `moves` are timed one after another.
const act = (id, group, title, minutes, how, more = {}) => ({ id, group, title, minutes, how, ...more });

export const ACTIVITIES = [
  act("up", "Body", "Get up and walk 30 steps", 1, ["Hold your phone and walk to another room. It counts for you.", "Once you’re standing, the hard part is over."], { go: "steps", steps: 30 }),
  act("water", "Body", "Drink a glass of water", 1, ["Leave a glass by your bed the night before.", "Finish it before coffee or tea."]),
  act("bed", "Reset", "Make your bed", 2, ["Pull the covers straight and sort the pillows.", "Good enough is fine. It’s one thing done."]),
  act("light", "Body", "Get some daylight", 5, ["Step outside, or stand by a bright window.", "Light early in the day helps set your body clock.", "Never look straight at the sun."]),
  act("stretch", "Body", "Gentle stretch", 4, ["Move slowly and keep breathing. Stop if anything hurts."], { moves: [["Roll your shoulders back", 30], ["Tilt your head to each side", 40], ["Reach one arm overhead, then the other", 40], ["Fold forward with soft knees", 40], ["Step back and stretch each calf", 50], ["Stand tall and breathe", 40]] }),
  act("move", "Body", "Wake up your muscles", 5, ["No equipment. Go at a pace where you could still talk.", "Skip anything that hurts or that a doctor has told you to avoid."], { moves: [["March on the spot", 45], ["Squat to a chair", 45], ["Push-ups against a wall", 45], ["Rest", 20], ["Raise your heels", 45], ["Bridges, lying on your back", 45], ["Shake it out", 40]] }),
  act("walk", "Body", "Walk outside", 10, ["Around the block is enough.", "Try it without headphones and notice three things."], { link: "parks" }),
  act("wash", "Reset", "Wash and get dressed", 10, ["Set out your clothes the night before.", "Leave your phone in another room."]),
  act("breakfast", "Body", "Breakfast without a screen", 10, ["Sit down for it, even if it’s small.", "Eat with someone if you can."]),
  act("breathe", "Mind", "Slow breathing", 2, ["Follow the circle: in for 4, out for 6."], { go: "breathe" }),
  act("story", "Mind", "Listen to a short story", 3, ["A story in the language you’re learning. Aim for the gist, not every word."], { go: "story" }),
  act("french", "Mind", "Five minutes of French", 5, ["Your next lesson, or a review if you’re up to date."], { go: "french" }),
  act("read", "Mind", "Read two pages", 5, ["A paper book works best. Keep it where you’ll see it."]),
  act("write", "Mind", "Clear your head", 3, ["Write down whatever is on your mind.", "You can sort it out later under Open loops."], { go: "loops" }),
  act("plan", "Day", "Choose today’s priority", 2, ["What would make today a good day? Pick one thing."], { go: "priority" }),
  act("pack", "Day", "Pack your bag", 3, ["Check today’s calendar, then pack only what you need."]),
  act("tidy", "Reset", "Tidy one surface", 3, ["Your desk, the bench or the bedside table. Stop when the timer does."]),
  act("thanks", "Mind", "Thank someone", 2, ["Tell someone at home, or decide who you’ll message once your apps open."], { link: "message" }),
];

export const STARTER = ["water", "bed", "light", "stretch", "french"];
export const PRESETS = [
  ["Quick", ["water", "stretch", "plan"]],
  ["Starter", STARTER],
  ["Full", ["up", "water", "bed", "light", "move", "wash", "breakfast", "breathe", "french", "read", "plan"]],
];
export const chosen = (ids) => ACTIVITIES.filter((a) => ids.includes(a.id));
export const minutesIn = (ids) => chosen(ids).reduce((n, a) => n + a.minutes, 0);

/** Questions for thinking something through. No AI: the answers are yours. */
export const THINK = [
  { ask: "What’s on your mind?", hint: "One situation, in a sentence or two." },
  { ask: "How would you like it to turn out?", hint: "Describe what good looks like." },
  { ask: "What’s true right now?", hint: "Facts first. What have you tried, and what’s in the way?" },
  { ask: "What could you do?", hint: "List at least three options, even silly ones." },
  { ask: "What will you do first?", hint: "Something small, with a time. This becomes your next step." },
];
