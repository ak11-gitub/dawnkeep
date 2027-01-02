// Lesson content. Each question is [question, answer, wrong, wrong, wrong, why].
// Pitched at about Year 9 to 10 in Australia. Legal Studies uses Victorian and federal law.
import { MATHS } from "./maths.js";
import { FRENCH } from "./french.js";
import { FRENCH_WORDS, FRENCH_STORIES, SPANISH_WORDS, SPANISH_STORIES } from "./languages.js";

const unit = (id, title, teach, questions) => ({ id, title, teach, questions });

/** The most-used words, ten at a time. */
const wordUnits = (id, groups, teach) => groups.map((words, i) => ({ id: `${id}-${i + 1}`, title: `Words ${i * 10 + 1} to ${i * 10 + 10}`, top: true, words,
  teach: teach[i] ?? ["Tap each word to hear it, then say it out loud.", "Look at the example too. Words stick better in a sentence.", "Don’t aim for perfect. You’ll meet these again in every story."] }));
const language = (lang, units) => units.map((u) => ({ ...u, lang }));

export const SUBJECTS = [
  { id: "french", title: "French", about: "Most-used words, stories and phrases", lang: "fr", stories: FRENCH_STORIES, units: language("fr", [...wordUnits("fw", FRENCH_WORDS, [
    ["These are the words people use most, so you’ll hear them in almost every sentence.", "Many change with the word after them: “le” for masculine, “la” for feminine.", "Don’t worry about grammar yet. Learn the sound and the meaning."]]), ...FRENCH]) },
  { id: "spanish", title: "Spanish", about: "Most-used words and stories", lang: "es", stories: SPANISH_STORIES, units: language("es", wordUnits("sw", SPANISH_WORDS, [
    ["These are the words people use most, so you’ll hear them in almost every sentence.", "Spanish is said the way it’s written. Once you know the sounds, you can read anything aloud.", "Don’t worry about grammar yet. Learn the sound and the meaning."],
    ["Questions start with an upside-down mark: “¿qué?”.", "An accent can change the meaning: “si” is “if”, and “sí” is “yes”.", "Spanish often leaves out “I” and “you”, because the verb already shows it."],
    null, ["“Es” is for what something is. “Está” is for where it is or how it feels.", "So “es mi hermano” is “he is my brother”, but “está en casa” is “he is at home”.", "Tap each word to hear it, then say it out loud."]])) },
  { id: "maths", title: "Maths", about: "New numbers every time", units: MATHS },
  { id: "science", title: "Science", about: "Biology, chemistry and physics", units: [
    unit("s-cells", "Cells and DNA", ["Cells are the building blocks of living things. The nucleus holds DNA, and mitochondria release energy from food.", "DNA is a long molecule packed into chromosomes. A gene is a section of DNA that carries instructions, often for making a protein.", "Humans usually have 46 chromosomes in 23 pairs: one of each pair from each parent."], [
      ["Which part of an animal cell holds most of its DNA?", "The nucleus", "The cell membrane", "The cytoplasm", "The ribosome", "The nucleus stores the chromosomes, which are made of DNA."],
      ["What do mitochondria do?", "Release energy from food", "Store the cell’s DNA", "Make sugar from sunlight", "Control what enters the cell", "Mitochondria carry out most of cellular respiration, which releases usable energy."],
      ["What is a gene?", "A section of DNA with instructions", "A type of blood cell", "A whole set of 46 chromosomes", "A protein that digests food", "Each gene is a stretch of DNA. Many genes carry the instructions for a protein."],
      ["How many chromosomes are in a typical human body cell?", "46", "23", "48", "92", "Body cells have 23 pairs, which is 46. Sperm and egg cells have 23."],
      ["In DNA, which base pairs with adenine (A)?", "Thymine (T)", "Cytosine (C)", "Guanine (G)", "Uracil (U)", "In DNA, A pairs with T and C pairs with G. Uracil is found in RNA."],
      ["Which process makes two genetically identical body cells?", "Mitosis", "Meiosis", "Fertilisation", "Photosynthesis", "Mitosis is for growth and repair. Meiosis makes sperm and egg cells, which have half the chromosomes."],
    ]),
    unit("s-evolution", "Evolution", ["Individuals in a species vary, and some of that variation is inherited.", "Those with helpful features are more likely to survive and reproduce, so those features become more common. This is natural selection.", "Evidence includes fossils, similar body structures and DNA comparisons."], [
      ["What does natural selection act on?", "Inherited variation in a population", "Skills learned in a lifetime", "Changes an animal chooses to make", "Only the largest animals", "Selection can only pass on differences that are inherited."],
      ["Why do some bacteria become harder to kill with antibiotics?", "Resistant bacteria survive and multiply", "Each bacterium learns to resist", "Antibiotics turn into food", "Bacteria grow thicker by choice", "Bacteria that already resist the drug survive, so their descendants become common."],
      ["What is a mutation?", "A change in DNA", "A new species", "A disease in every case", "A type of fossil", "Mutations are changes in the DNA sequence. They can be harmful, helpful or have no effect."],
      ["A whale’s flipper and a human arm have similar bones. What does this suggest?", "They share a common ancestor", "Whales once had human parents", "They live in the same place", "They eat similar food", "Similar underlying structures with different uses are evidence of shared ancestry."],
      ["In undisturbed layers of rock, where are the oldest fossils usually found?", "In the lowest layers", "In the top layer", "Only on the surface", "Spread evenly", "Layers build up over time, so lower layers are normally older."],
      ["In evolution, what does “fitness” mean?", "Success at surviving and reproducing", "How fast an animal runs", "How strong an animal is", "How long an animal sleeps", "A fit organism is one that leaves more offspring in its environment."],
    ]),
    unit("s-atoms", "Atoms and the periodic table", ["An atom has protons and neutrons in its nucleus, with electrons around it.", "The atomic number is the number of protons, and it decides which element it is.", "Elements in the same column, or group, tend to react in similar ways."], [
      ["Which particle has a negative charge?", "Electron", "Proton", "Neutron", "Nucleus", "Electrons are negative, protons are positive and neutrons have no charge."],
      ["What does an element’s atomic number tell you?", "Its number of protons", "Its number of neutrons", "Its total mass in grams", "Its number of bonds", "Every atom of an element has the same number of protons."],
      ["An atom has 11 protons and 12 neutrons. What is its mass number?", "23", "11", "12", "1", "Mass number is protons plus neutrons: 11 + 12 = 23. This is sodium."],
      ["What are isotopes?", "Atoms of one element with different neutron counts", "Atoms with different proton counts", "Molecules made of two metals", "Atoms that have lost all electrons", "Isotopes have the same number of protons but different numbers of neutrons."],
      ["Why do elements in the same group react in similar ways?", "They have similar outer electrons", "They have equal mass", "They are all metals", "They have equal neutrons", "Reactions depend mostly on the electrons in the outer shell."],
      ["What charge does a sodium atom have after losing one electron?", "1+", "1−", "2+", "No charge", "Losing a negative electron leaves one more proton than electrons, so the ion is positive."],
    ]),
    unit("s-reactions", "Chemical reactions", ["In a chemical reaction, atoms are rearranged into new substances. None are created or destroyed, so mass is conserved.", "Acid + base makes a salt and water. A pH below 7 is acidic, 7 is neutral and above 7 is basic.", "Reactions speed up with higher temperature, higher concentration, more surface area or a catalyst."], [
      ["What must be equal on both sides of a balanced equation?", "The number of each type of atom", "The number of molecules", "The number of substances", "The volume of gas", "Atoms are only rearranged, so each type must balance."],
      ["What does an acid and a base usually make?", "A salt and water", "Oxygen and hydrogen", "A metal and water", "Only carbon dioxide", "This is a neutralisation reaction."],
      ["Which pH is the most acidic?", "2", "6", "7", "12", "The lower the pH, the more acidic the solution."],
      ["What does a catalyst do?", "Speeds up a reaction without being used up", "Stops a reaction from starting", "Adds extra atoms to the product", "Makes every reaction release heat", "A catalyst gives the reaction an easier path and is still there at the end."],
      ["Why does powdered chalk react faster than a lump?", "It has more surface area", "It has more mass", "It is a different substance", "It is always hotter", "More surface means more collisions between particles each second."],
      ["10 g of A reacts fully with 6 g of B in a sealed jar. What is the mass of the products?", "16 g", "4 g", "10 g", "60 g", "Mass is conserved: 10 g + 6 g = 16 g."],
    ]),
    unit("s-forces", "Forces and motion", ["An object keeps its speed and direction unless an unbalanced force acts on it.", "Net force = mass × acceleration, or F = ma. Force is in newtons.", "Average speed = distance ÷ time."], [
      ["What force gives a 2 kg object an acceleration of 3 m/s²?", "6 N", "5 N", "1.5 N", "1 N", "F = ma = 2 × 3 = 6 N."],
      ["A car travels 150 km in 2 hours. What is its average speed?", "75 km/h", "300 km/h", "152 km/h", "50 km/h", "Speed = distance ÷ time = 150 ÷ 2 = 75 km/h."],
      ["A book rests on a table. What is the net force on it?", "Zero", "Its weight, downwards", "The table’s push, upwards", "Twice its weight", "The upward push and the weight balance, so the net force is zero."],
      ["You push on a wall. What does the wall do?", "Pushes back equally hard", "Pushes back half as hard", "Nothing at all", "Pushes back harder", "Newton’s third law: forces come in equal and opposite pairs."],
      ["What is the difference between mass and weight?", "Weight is a force that depends on gravity", "Mass changes on the Moon but weight doesn’t", "They are the same thing", "Mass is measured in newtons", "Your mass stays the same on the Moon, but your weight is lower because gravity is weaker."],
      ["Why do seatbelts matter in a sudden stop?", "Your body tends to keep moving", "Your body becomes heavier", "Gravity turns off briefly", "The car speeds up", "This is inertia: without a force to stop you, you carry on at the car’s old speed."],
    ]),
    unit("s-energy", "Energy, waves and electricity", ["Energy can’t be created or destroyed, only transferred or changed in form.", "Wave speed = frequency × wavelength.", "Voltage = current × resistance, or V = IR."], [
      ["A wave has a frequency of 5 Hz and a wavelength of 2 m. How fast is it?", "10 m/s", "2.5 m/s", "7 m/s", "0.4 m/s", "Speed = frequency × wavelength = 5 × 2 = 10 m/s."],
      ["A 3 A current flows through a 4 Ω resistor. What is the voltage?", "12 V", "7 V", "0.75 V", "1.3 V", "V = IR = 3 × 4 = 12 V."],
      ["Which can travel through empty space?", "Light", "Sound", "Water waves", "Earthquake waves", "Light is an electromagnetic wave. The others need a material to travel through."],
      ["A lamp uses 100 J and gives out 20 J of light. How efficient is it?", "20%", "80%", "5%", "120%", "Useful energy ÷ total energy = 20 ÷ 100 = 20%. The rest is mostly heat."],
      ["What happens to the other globes if one breaks in a simple series circuit?", "They all go out", "They all get brighter", "Nothing changes", "Only the next one goes out", "A series circuit has one path, so a break stops the current everywhere."],
      ["A ball falls. What is its energy mostly changing from and to?", "Gravitational potential to kinetic", "Kinetic to chemical", "Heat to electrical", "Kinetic to gravitational potential", "It loses height and gains speed."],
    ]),
  ] },
  { id: "english", title: "English", about: "Writing, reading and argument", units: [
    unit("e-persuade", "Persuasive techniques", ["Writers persuade through logic, emotion and credibility. Naming the technique is only the first step.", "The marks are in the effect: what does it make this audience think or feel, and how does that help the argument?", "A useful pattern: technique, short quote, effect on the audience, link to the writer’s aim."], [
      ["“Do we really want our children breathing this?” What technique is this?", "Rhetorical question", "Statistic", "Simile", "Anecdote", "It isn’t asking for an answer. It pushes the reader towards one."],
      ["“As a nurse of 30 years, I have seen this first-hand.” What does this mainly build?", "Credibility", "Humour", "Suspense", "Rhythm", "Experience makes the speaker seem trustworthy. This is an appeal to authority or ethos."],
      ["Why might a writer use “we” and “our”?", "To make readers feel included", "To sound uncertain", "To show the writer is alone", "To hide the topic", "Inclusive language suggests a shared problem and shared responsibility."],
      ["“Critics of the plan are just lazy.” What is wrong with this argument?", "It attacks people, not their ideas", "It uses too much evidence", "It is a metaphor", "It is too formal", "This is an ad hominem attack."],
      ["What is an anecdote?", "A short personal story", "A repeated sound", "A set of figures", "A formal conclusion", "Anecdotes make an issue feel human, though one story isn’t proof."],
      ["Which sentence explains an effect rather than just naming a technique?", "The word “crisis” alarms readers, making delay seem dangerous", "The writer uses the word “crisis”", "The writer uses emotive language", "The text contains many techniques", "It says what the word does to readers and why that helps the writer."],
    ]),
    unit("e-literary", "Literary techniques", ["A simile compares using “like” or “as”. A metaphor says one thing is another.", "Symbolism gives an object a deeper meaning. Foreshadowing hints at what is coming.", "Themes are ideas a text explores, such as “power can isolate people”, not single words like “power”."], [
      ["“The classroom was a zoo.” What is this?", "Metaphor", "Simile", "Personification", "Alliteration", "It says the classroom is a zoo, with no “like” or “as”."],
      ["“The wind whispered through the trees.” What is this?", "Personification", "Simile", "Hyperbole", "Irony", "Whispering is a human action given to the wind."],
      ["What is foreshadowing?", "A hint about what will happen later", "A scene set in the past", "A summary at the end", "A sudden change of narrator", "Foreshadowing builds tension and makes later events feel earned."],
      ["Which of these is a theme rather than a topic?", "Loyalty can lead people to do wrong", "Loyalty", "A family in Melbourne", "The main character", "A theme says something about a topic."],
      ["A fire station burns down. What kind of irony is this?", "Situational irony", "Verbal irony", "Dramatic irony", "No irony", "The outcome is the opposite of what you’d expect."],
      ["What does a first-person narrator use?", "“I” and “me”", "Only “they”", "Only “you”", "No pronouns", "A first-person narrator is inside the story, so we only get their view."],
    ]),
    unit("e-essay", "Building an essay", ["Your contention is your answer to the question. Every paragraph should help prove it.", "TEEL: topic sentence, evidence, explanation, link. Most of the marks are in the explanation.", "Keep quotes short and fit them into your own sentence."], [
      ["What is a contention?", "Your main argument", "A list of characters", "The first quote", "A summary of the plot", "It is the position that the whole essay defends."],
      ["In TEEL, what does the second E usually stand for?", "Explanation", "Ending", "Emotion", "Exception", "Topic sentence, evidence, explanation, link."],
      ["What should a topic sentence do?", "State the paragraph’s main point", "Give a long quote", "Retell the opening scene", "Introduce a new essay question", "The reader should know what the paragraph will prove."],
      ["Which uses a quote most smoothly?", "Her “cold, bright” smile hides her fear", "She smiles. “Her cold, bright smile.”", "A quote is “cold, bright”", "“Cold, bright” is a quote about her", "The quoted words sit inside the writer’s own sentence."],
      ["Which part usually earns the most marks in a body paragraph?", "Explaining how the evidence proves your point", "The number of quotes", "The length of the first sentence", "Retelling the plot", "Analysis is what separates a strong answer from a summary."],
      ["What should a conclusion avoid?", "New evidence", "The contention", "A clear final sentence", "Links to the main points", "New evidence belongs in the body, where you have room to explain it."],
    ]),
    unit("e-grammar", "Grammar and punctuation", ["A sentence needs a subject and a verb. Two full sentences can’t be joined by a comma alone.", "Apostrophes show missing letters or ownership. “It’s” always means “it is” or “it has”.", "A semicolon joins two closely related full sentences."], [
      ["Which is correct?", "The dog wagged its tail", "The dog wagged it’s tail", "The dog wagged its’ tail", "The dog wagged it tail", "“Its” shows ownership. “It’s” means “it is” or “it has”."],
      ["Which sentence is punctuated correctly?", "It was late, so we left", "It was late, we left", "It was late we left", "It, was late so we left", "Two full sentences need a joining word, a semicolon or a full stop."],
      ["One student owns a bag. Which is correct?", "The student’s bag", "The students bag", "The students’ bag", "The student bag’s", "For one owner, add an apostrophe and s. “Students’” means more than one student."],
      ["Which is correct?", "They’re putting their bags over there", "Their putting they’re bags over there", "There putting their bags over they’re", "They’re putting there bags over their", "They’re means they are, their shows ownership and there is a place."],
      ["Which is in the active voice?", "The committee cancelled the event", "The event was cancelled", "The event was cancelled by the committee", "The event had been cancelled", "In the active voice, the subject does the action."],
      ["Which sentence uses “affect” correctly?", "Lack of sleep can affect your marks", "The affect was huge", "It had no affect", "Sleep has an affect on marks", "“Affect” is usually the verb. “Effect” is usually the noun."],
    ]),
    unit("e-reading", "Reading closely", ["Tone is the writer’s attitude, such as critical, hopeful or sarcastic. It can shift within a text.", "Connotation is the feeling a word carries beyond its plain meaning.", "Inference means using clues in the text to work out what isn’t said."], [
      ["“Slim” and “scrawny” both mean thin. What differs?", "Their connotation", "Their spelling only", "Their tense", "Their grammar", "“Slim” sounds positive and “scrawny” sounds negative."],
      ["What is an inference?", "A conclusion drawn from clues", "A direct quote", "A guess with no evidence", "The title of a text", "Good inferences can be backed up with details from the text."],
      ["“Oh great, another meeting.” What is the likely tone?", "Sarcastic", "Grateful", "Frightened", "Formal", "The words are positive, but the meaning is the opposite."],
      ["Why might a writer use a very short sentence after several long ones?", "To create emphasis", "To save paper", "To hide the main idea", "To show the past tense", "The sudden change draws attention to that moment."],
      ["Which is a fact rather than an opinion?", "The bridge opened in 1932", "The bridge is beautiful", "The bridge should be repainted", "The bridge is the best in the world", "A fact can be checked. Opinions are judgements."],
      ["What is the target audience of a text?", "The people it is written for", "Everyone who can read", "The person who wrote it", "The people named in it", "Knowing the audience helps you explain why choices were made."],
    ]),
  ] },
  { id: "legal", title: "Legal Studies", about: "Australian law, with Victorian courts", units: [
    unit("l-basics", "What law is for", ["Laws are rules made by the state and enforced by courts. They protect people, settle disputes and set limits on behaviour.", "The rule of law means that everyone, including the government, must follow the law.", "Statute law is made by parliament. Common law is made by judges when they decide cases."], [
      ["What does the rule of law mean?", "Everyone must follow the law", "Judges can change any law", "Only citizens must follow the law", "Police make the laws", "No person or government is above the law."],
      ["Who makes statute law?", "Parliament", "Judges", "The police", "Lawyers", "Statutes are also called Acts of Parliament."],
      ["What is common law?", "Law developed by judges in cases", "Law that everyone already knows", "Rules made by schools", "Law made by local councils", "Courts create it when they settle disputes and interpret statutes."],
      ["If a statute and common law conflict, which usually wins?", "The statute", "The common law", "Whichever is older", "Neither", "Parliament can override common law, as long as it stays within its constitutional power."],
      ["Which is a legal rule, not just a social one?", "Drivers must hold a licence", "Say thank you for a gift", "Don’t talk with your mouth full", "Arrive early to a party", "A court can enforce it, with a penalty for breaking it."],
      ["Which is a principle of justice studied in VCE Legal Studies?", "Fairness", "Popularity", "Speed", "Profit", "The three principles are fairness, equality and access."],
    ]),
    unit("l-parliament", "Parliament and making laws", ["Federal Parliament has the King, represented by the Governor-General, plus the Senate and the House of Representatives.", "A bill is a proposed law. It usually passes both houses and then receives royal assent to become an Act.", "The government is formed by the party or coalition with majority support in the House of Representatives."], [
      ["What is a proposed law called?", "A bill", "An Act", "A verdict", "A charge", "It becomes an Act once it is passed and receives royal assent."],
      ["What are the two houses of federal Parliament?", "Senate and House of Representatives", "Senate and High Court", "Cabinet and Senate", "House of Lords and House of Commons", "A bill normally has to pass both."],
      ["What is the final step before a federal bill becomes an Act?", "Royal assent", "A referendum", "High Court approval", "A police review", "The Governor-General gives assent on behalf of the King."],
      ["What are Victoria’s two houses of parliament?", "Legislative Assembly and Legislative Council", "Senate and House of Representatives", "County Court and Supreme Court", "Cabinet and Council", "The Assembly is the lower house and the Council is the upper house."],
      ["How many senators does each state have?", "12", "6", "2", "It depends on population", "Each state has 12 whatever its size. Each mainland territory has 2."],
      ["What is delegated legislation?", "Rules made by a body that parliament has authorised", "Laws made by foreign parliaments", "Judgments of the High Court", "Bills that were rejected", "Local council by-laws are an example."],
    ]),
    unit("l-courts", "Courts", ["Victoria’s main courts, from lowest to highest, are the Magistrates’ Court, County Court and Supreme Court. The High Court is above them all.", "A hierarchy allows appeals, lets courts specialise, and makes precedent work.", "Under precedent, lower courts follow the reasoning of higher courts in the same hierarchy in similar cases."], [
      ["Which is the lowest of these courts?", "Magistrates’ Court", "County Court", "Supreme Court", "High Court", "It hears the largest number of cases."],
      ["What is the highest court in Australia?", "The High Court", "The Federal Court", "The Supreme Court of Victoria", "The County Court", "It hears final appeals and cases about the Constitution."],
      ["What does precedent mean?", "Following the reasoning in earlier similar cases", "Letting the jury choose the law", "Hearing the oldest case first", "Asking parliament to decide", "Precedent makes decisions more consistent and predictable."],
      ["Up to what amount can the Magistrates’ Court of Victoria decide most civil claims?", "$100,000", "$10,000", "$1 million", "There is no limit", "Larger claims generally go to the County Court or the Supreme Court."],
      ["Which court would hear a murder trial in Victoria?", "Supreme Court", "Magistrates’ Court", "County Court", "VCAT", "The Trial Division of the Supreme Court hears the most serious crimes."],
      ["What is an appeal?", "Asking a higher court to review a decision", "Starting a new case about something else", "A request for more police", "A vote by the jury", "The right to appeal depends on the grounds, such as an error of law."],
    ]),
    unit("l-criminal", "Criminal law", ["Criminal law deals with behaviour that harms society. The state prosecutes the accused.", "The prosecution must prove guilt beyond reasonable doubt. Until then, the accused is presumed innocent.", "Most crimes need a guilty act, actus reus, and a guilty mind, mens rea."], [
      ["Who must prove guilt in a criminal case?", "The prosecution", "The accused", "The judge", "The victim", "The burden of proof is on the side bringing the case."],
      ["What is the standard of proof in a criminal case?", "Beyond reasonable doubt", "On the balance of probabilities", "Beyond any doubt at all", "More likely than not", "It’s high because the consequences can be serious."],
      ["What does mens rea mean?", "Guilty mind", "Guilty act", "Guilty plea", "Not guilty", "It’s the mental part of a crime, such as intention or recklessness."],
      ["What are strict liability offences?", "Offences that don’t need a guilty mind", "Offences that always lead to prison", "Offences with no defence of any kind", "Offences only police can commit", "Many traffic offences work this way."],
      ["How many jurors usually decide a criminal trial in Victoria?", "12", "6", "10", "15", "Criminal juries have 12. Civil juries in Victoria have 6."],
      ["What is the minimum age of criminal responsibility in Victoria?", "12", "10", "14", "18", "Victoria raised it from 10 to 12 on 30 September 2025. The age differs between states."],
    ]),
    unit("l-civil", "Civil law", ["Civil law settles disputes between people or organisations. The aim is to put things right, not to punish.", "The plaintiff brings the case against the defendant and must prove it on the balance of probabilities.", "In negligence, the plaintiff shows a duty of care, a breach, and harm caused by that breach."], [
      ["Who starts a civil case?", "The plaintiff", "The prosecution", "The police", "The jury", "The person being sued is the defendant."],
      ["What is the standard of proof in a civil case?", "On the balance of probabilities", "Beyond reasonable doubt", "Beyond any doubt", "With complete certainty", "It means more likely than not."],
      ["What is the main purpose of damages?", "To compensate the plaintiff", "To send someone to prison", "To pay the judge", "To punish every defendant", "Damages are money meant to return the plaintiff to where they would have been."],
      ["Which must be shown in a negligence claim?", "A duty of care was breached", "The defendant meant to cause harm", "A crime was committed", "A contract was signed", "Negligence is about carelessness, so intention isn’t needed."],
      ["Which is a civil matter?", "A dispute over an unpaid invoice", "Armed robbery", "Assault charges", "Drink driving charges", "It’s a dispute between two parties. The others are prosecuted by the state."],
      ["In mediation, who decides the outcome?", "The parties themselves", "The mediator", "A jury", "A police officer", "A mediator helps the parties reach their own agreement."],
    ]),
    unit("l-constitution", "The Constitution and rights", ["The Constitution came into force on 1 January 1901. It divides power between the federal and state parliaments.", "It can only be changed by a referendum with a double majority: most voters nationally, and most voters in at least four of the six states.", "Australia has no national bill of rights. Victoria has a Charter of Human Rights and Responsibilities."], [
      ["What does a double majority need?", "A national majority and a majority in at least 4 states", "Two votes on two days", "A majority in both houses and the High Court", "Two-thirds of all voters", "Both parts must be met for the Constitution to change."],
      ["Of the 44 proposed changes put to voters, how many have passed?", "8", "44", "22", "0", "The most recent successes were in 1977."],
      ["What are exclusive powers?", "Powers only the federal Parliament holds", "Powers shared with the states", "Powers left to the states", "Powers held by local councils", "Defence and currency are examples."],
      ["What are residual powers?", "Powers left to the states", "Powers held only by the Commonwealth", "Powers held by the High Court", "Powers that have expired", "They aren’t listed in the Constitution. Most criminal law and schooling are examples."],
      ["If a valid state law and a valid federal law conflict, which wins?", "The federal law", "The state law", "The older law", "The stricter law", "Section 109 makes the state law invalid to the extent that it conflicts."],
      ["Why keep parliament, government and courts separate?", "To stop one group having all the power", "To save money", "To make trials faster", "To let judges write all the laws", "This is the separation of powers. In Australia, the courts are kept strictly independent."],
    ]),
  ] },
  { id: "skills", title: "Life skills", about: "Studying, money and clear thinking", units: [
    unit("k-study", "How to study", ["Test yourself instead of rereading. Pulling an answer from memory strengthens it.", "Spread practice over days. A little on Monday, Wednesday and Saturday beats one long night.", "Mix problem types, so you practise choosing the method as well as using it."], [
      ["Which usually helps you remember more?", "Testing yourself", "Rereading the chapter", "Highlighting every line", "Copying the notes out", "A major 2013 review rated practice testing as one of the two most useful study techniques."],
      ["You have three hours to study a topic. What is usually best?", "One hour on each of three days", "Three hours the night before", "Three hours with music and messages", "Three hours of rereading", "Spacing gives you time to forget a little, and recalling it again makes it stick."],
      ["What is interleaving?", "Mixing different types of problems", "Doing one type until it’s perfect", "Studying with friends", "Writing between the lines", "You practise working out which method fits, as you must in a test."],
      ["What should you do first when you get a practice question wrong?", "Find out why, then try it again later", "Skip that topic", "Read the whole book again", "Assume you’re bad at it", "Mistakes you correct are some of the most useful practice there is."],
      ["What is a good way to check that you understand something?", "Explain it simply without notes", "See if the page looks familiar", "Count your highlights", "Read it faster", "Familiar isn’t the same as known. Gaps show up when you explain."],
      ["Where is the best place for your phone while you study?", "In another room", "Face down on the desk", "In your hand on silent", "Next to your book", "Out of reach means one less decision to keep making."],
    ]),
    unit("k-money", "Money basics", ["Spend less than you earn, and keep some aside for surprises.", "Interest works for you when you save and against you when you borrow.", "Inflation means prices rise over time, so the same money buys less."], [
      ["What is compound interest?", "Interest on your money and on past interest", "A fee for opening an account", "Interest paid only once", "A tax on savings", "It grows faster the longer you leave it."],
      ["What does inflation do to $100 kept in a drawer?", "It buys less over time", "It grows in value", "Nothing at all", "It earns interest", "The number stays the same, but prices rise."],
      ["What is an emergency fund for?", "Unexpected costs", "Planned holidays", "Buying shares", "Weekly groceries", "It stops a surprise bill becoming a debt."],
      ["A $50 item is 20% off. What do you pay?", "$40", "$30", "$45", "$48", "20% of $50 is $10, so you pay $40."],
      ["What does superannuation mainly pay for?", "Retirement", "Rent this month", "School fees", "Car insurance", "In Australia, employers pay into super for most workers."],
      ["You owe $1,000 on a card at 20% a year and pay nothing. About how much interest builds up in a year?", "At least $200", "About $20", "About $2", "None", "20% of $1,000 is $200, and compounding makes it a little more."],
    ]),
    unit("k-thinking", "Clear thinking", ["Two things happening together doesn’t mean that one caused the other.", "We notice evidence that agrees with us and miss the rest. This is confirmation bias.", "Before you share a claim, ask who is saying it, how they know, and what others found."], [
      ["Ice cream sales and sunburn rise together. What is the best explanation?", "Hot, sunny weather affects both", "Ice cream causes sunburn", "Sunburn makes people buy ice cream", "It must be chance", "A third factor can drive two things at once."],
      ["What is confirmation bias?", "Favouring evidence that agrees with you", "Checking facts twice", "Changing your mind often", "Trusting only experts", "Looking for evidence against your view is a good defence."],
      ["Someone keeps going with a bad film because they paid for it. What is this?", "The sunk cost fallacy", "Confirmation bias", "A fair test", "Peer pressure", "The money is gone either way, so only the next two hours matter."],
      ["A survey asks only gym members how fit Australians are. What is the problem?", "The sample isn’t representative", "The question is too short", "There are too many answers", "Nothing is wrong", "Gym members are likely to be fitter than average."],
      ["Which gives the strongest evidence that a medicine works?", "A large randomised controlled trial", "One friend’s experience", "A celebrity’s post", "The label’s design", "Random groups make it more likely that the medicine caused the difference."],
      ["“Either you support this plan or you hate our town.” What is wrong here?", "It ignores other options", "It uses statistics", "It’s too polite", "It’s a question", "This is a false dilemma."],
    ]),
  ] },
];
