export const phases = {
  menstrual: { name: 'Menstrual', emoji: '🩸', summary: 'Low battery. Comfort mode.' },
  follicular: { name: 'Follicular', emoji: '🌱', summary: 'Energy and mood on the way up. The good stretch.' },
  ovulation: { name: 'Ovulation', emoji: '✨', summary: "Often when she's most confident and keen." },
  luteal: { name: 'Luteal', emoji: '🌙', summary: 'Calmer and slower. Starting to run out of steam.' },
  premenstrual: { name: 'PMS', emoji: '⚠️', summary: 'Shorter fuse, more sensitive. Tread carefully.' },
};

export const outlook = {
  menstrual: { feeling: 'Low battery.', tip: 'Comfort mode: warm food, heat pad, zero drama.' },
  follicular: { feeling: 'The good stretch.', tip: 'Often her easiest stretch. Good time to pitch that trip.' },
  ovulation: { feeling: 'Often confident and keen.', tip: 'Book the date night.' },
  luteal: { feeling: 'Slowing down.', tip: 'A cosy night in beats a big plan.' },
  premenstrual: { feeling: 'Short fuse, big feelings.', tip: 'Bring snacks and listen.' },
};

export const topicGroups = ['HER MOOD', 'YOU TWO', 'SAYING YES', 'BODY'];

export const topics = [
  {
    id: 'energy',
    group: 'BODY',
    emoji: '⚡',
    name: 'Energy',
    byPhase: {
      menstrual: { text: "She's tired and heavy. Cramps and back pain are common.", research: 'well' },
      follicular: { text: 'Her energy builds day by day, and she feels lighter.', research: 'little' },
      ovulation: { text: 'Some women feel their most energetic around now.', research: 'little' },
      luteal: { text: "Energy dips. She runs hot this week, so don't fight her over the duvet.", research: 'some' },
      premenstrual: { text: 'Bloating, sore breasts and tiredness are common.', research: 'well' },
    },
  },
  {
    id: 'sex',
    group: 'YOU TWO',
    emoji: '🔥',
    name: 'Sex & desire',
    byPhase: {
      menstrual: { text: 'Usually lower, though some women want it more during or just after.', research: 'some' },
      follicular: { text: 'Desire often picks up after her period. See if hers does.', research: 'some' },
      ovulation: {
        text: "Desire often peaks around now, though some women notice nothing, or the opposite. It's also when she's most likely to get pregnant, so sort contraception unless you're trying.",
        research: 'some',
      },
      luteal: { text: 'Desire often dips a bit. Cuddles may beat sex.', research: 'some' },
      premenstrual: {
        text: "Lower for some women, higher for others. Bloating and sore breasts don't help. If she says no, don't take it personally.",
        research: 'some',
      },
    },
  },
  {
    id: 'appetite',
    group: 'BODY',
    emoji: '🍫',
    name: 'Appetite',
    byPhase: {
      menstrual: { text: 'Comfort food, warm food, chocolate.', research: 'little' },
      follicular: { text: 'Appetite normal or a little lower.', research: 'some' },
      ovulation: { text: 'Appetite at its lowest for many women.', research: 'some' },
      luteal: { text: 'She may get a bit hungrier. Her body burns slightly more energy now.', research: 'some' },
      premenstrual: { text: 'Cravings for a lot of women, often sweet, salty or carbs. Hungry means angrier, so keep snacks nearby.', research: 'some' },
    },
  },
  {
    id: 'emotions',
    group: 'HER MOOD',
    emoji: '💧',
    name: 'Emotions',
    byPhase: {
      menstrual: {
        text: 'Relieved the run-up is over, but tired and low. Her mood usually lifts after day 2 or 3.',
        research: 'some',
      },
      follicular: { text: 'Her most stable, positive mood. Things roll off her.', research: 'some' },
      ovulation: { text: 'Upbeat and outgoing.', research: 'some' },
      luteal: { text: 'Calmer and more inward. Small things start to land harder.', research: 'little' },
      premenstrual: { text: 'Her most sensitive, for a lot of women. Quicker to cry, mood swings, feels everything more.', research: 'some' },
    },
  },
  {
    id: 'patience',
    group: 'HER MOOD',
    emoji: '🧨',
    name: 'Patience',
    byPhase: {
      menstrual: { text: 'Low on heavy or painful days.', research: 'some' },
      follicular: { text: 'Plenty of it.', research: 'some' },
      ovulation: { text: 'Still plenty.', research: 'some' },
      luteal: { text: 'Slowly shrinking.', research: 'little' },
      premenstrual: {
        text: 'Shortest fuse, for a lot of women. Habits she ignores all month (dishes, loud chewing, being late) suddenly matter.',
        research: 'some',
      },
    },
  },
  {
    id: 'self',
    group: 'HER MOOD',
    emoji: '🪞',
    name: 'Self-worth',
    byPhase: {
      menstrual: { text: 'She may feel puffy and unattractive. Compliments help.', research: 'some' },
      follicular: { text: 'Confidence coming back.', research: 'some' },
      ovulation: { text: 'Often feels a bit more attractive. Tell her she is.', research: 'some' },
      luteal: { text: 'Confidence steady, maybe slipping.', research: 'little' },
      premenstrual: {
        text: 'Harder on herself about her weight, looks, work and the two of you. Reassurance goes a long way.',
        research: 'some',
      },
    },
  },
  {
    id: 'impulse',
    group: 'SAYING YES',
    emoji: '🎲',
    name: "Impulse: things she normally wouldn't",
    note: "There's no good evidence she's easier to talk round at any time of the month. What changes is her energy and patience. A maybe is a no.",
    byPhase: {
      menstrual: { text: 'Comfort-driven: treats, takeaway, "I deserve this" buys.', research: 'little' },
      follicular: {
        text: 'More up for new things and saying yes to plans, but still thinks it through.',
        research: 'little',
      },
      ovulation: {
        text: 'Some say women are more daring now. A lab test of 124 women found no difference.',
        research: 'little',
      },
      luteal: { text: 'Back to careful and routine.', research: 'little' },
      premenstrual: {
        text: 'She may impulse buy a bit more: retail therapy, "treat myself". Not the week to spring something big on her.',
        research: 'little',
      },
    },
  },
  {
    id: 'openness',
    group: 'SAYING YES',
    emoji: '🗺️',
    name: 'Openness to plans',
    note: "There's no good evidence she's easier to talk round at any time of the month. What changes is her energy and patience. A maybe is a no.",
    byPhase: {
      menstrual: { text: 'Not much appetite for plans. Suggest something easy and cosy.', research: 'little' },
      follicular: {
        text: "A good time to suggest trips or something new. She's often feeling well and past the rough days.",
        research: 'little',
      },
      ovulation: { text: 'Up for going out and trying things. Great for dates.', research: 'little' },
      luteal: { text: 'Prefers routine and staying in.', research: 'little' },
      premenstrual: { text: "New ideas can feel like pressure. If it isn't urgent, wait a week.", research: 'little' },
    },
  },
  {
    id: 'thinking',
    group: 'SAYING YES',
    emoji: '🧠',
    name: 'Thinking & decisions',
    note: 'Research finds no real change in reasoning, memory or intelligence across the cycle. What changes is mood, and mood colours how things feel.',
    byPhase: {
      menstrual: { text: 'Thinking is clear, but tiredness and pain can make it harder to focus.', research: 'some' },
      follicular: { text: 'Focused and motivated. Good time to plan and decide things together.', research: 'little' },
      ovulation: { text: 'Often feels confident. Her reasoning is the same as any other week.', research: 'little' },
      luteal: { text: 'Same as any other week.', research: 'some' },
      premenstrual: {
        text: 'Her logic is the same, her feelings are louder. Arguing with "facts" won\'t help; listening will. Some women get brain fog.',
        research: 'some',
      },
    },
  },
  {
    id: 'reactions',
    group: 'HER MOOD',
    emoji: '🌋',
    name: 'Reactions',
    byPhase: {
      menstrual: { text: "Quick to snap if she's in pain.", research: 'some' },
      follicular: { text: "Things that'd normally wind her up don't. Enjoy it.", research: 'some' },
      ovulation: { text: 'Easygoing, maybe more playful.', research: 'little' },
      luteal: { text: 'Starting to take things more personally.', research: 'little' },
      premenstrual: {
        text: 'Her strongest reactions, for a lot of women. Her feelings are real even if the trigger looks small. Never ask "is it your period?".',
        research: 'some',
      },
    },
  },
  {
    id: 'closeness',
    group: 'YOU TWO',
    emoji: '🫂',
    name: 'Closeness',
    byPhase: {
      menstrual: { text: 'Wants comfort: blankets, a hot water bottle, being looked after.', research: 'little' },
      follicular: { text: 'Sociable. Wants to see friends and go out.', research: 'little' },
      ovulation: { text: 'Often a bit more affectionate and flirty.', research: 'some' },
      luteal: { text: 'Homebody mode. Quiet nights in.', research: 'little' },
      premenstrual: { text: 'Some women want holding, some want space, some want both. Ask which.', research: 'little' },
    },
  },
  {
    id: 'conflict',
    group: 'YOU TWO',
    emoji: '🗣️',
    name: 'Conflict',
    byPhase: {
      menstrual: { text: 'Skip heavy talks on painful days.', research: 'little' },
      follicular: { text: 'Usually a calm time to talk through problems.', research: 'little' },
      ovulation: { text: 'As good a time as any to talk things through.', research: 'little' },
      luteal: { text: 'OK, but keep it short.', research: 'little' },
      premenstrual: {
        text: "Worst window to start a serious talk. If she brings something up, listen. Don't defend yourself or try to fix it. Save your own complaints for later.",
        research: 'little',
      },
    },
  },
  {
    id: 'spending',
    group: 'SAYING YES',
    emoji: '🛍️',
    name: 'Spending',
    byPhase: {
      menstrual: { text: 'Comfort buys: food, cosy things, treats.', research: 'little' },
      follicular: { text: 'Nothing unusual.', research: 'little' },
      ovulation: { text: 'Might spend a bit more on clothes and looks.', research: 'little' },
      luteal: { text: 'About normal, creeping up as PMS gets closer.', research: 'little' },
      premenstrual: { text: 'More impulse buys. Sales and online shopping are harder to resist.', research: 'little' },
    },
  },
  {
    id: 'stress',
    group: 'HER MOOD',
    emoji: '🌀',
    name: 'Stress',
    byPhase: {
      menstrual: { text: 'Moderate. Feeling rough physically adds to it.', research: 'some' },
      follicular: { text: 'Takes stress in her stride.', research: 'little' },
      ovulation: { text: 'Still takes it in her stride.', research: 'little' },
      luteal: { text: 'Stress starts to hit a bit harder.', research: 'little' },
      premenstrual: { text: 'Worries more, overthinks, gets overwhelmed sooner. True for a lot of women, not all.', research: 'some' },
    },
  },
  {
    id: 'sleep',
    group: 'BODY',
    emoji: '🛌',
    name: 'Sleep',
    byPhase: {
      menstrual: { text: 'Pain can disturb her sleep, and she may need more of it.', research: 'some' },
      follicular: { text: 'Sleeps well.', research: 'some' },
      ovulation: { text: 'Sleeps well.', research: 'little' },
      luteal: { text: 'Runs warmer at night, so sleep can get lighter.', research: 'some' },
      premenstrual: { text: 'Worst sleep of the month for a lot of women: restless, waking up, tired in the day.', research: 'some' },
    },
  },
  {
    id: 'exercise',
    group: 'BODY',
    emoji: '🏃',
    name: 'Exercise',
    byPhase: {
      menstrual: { text: 'Whatever she feels up to. Gentle is fine, and so is her usual workout.', research: 'little' },
      follicular: { text: 'She may feel up for harder workouts, though her strength barely changes across the month.', research: 'little' },
      ovulation: { text: "Good for active dates if she's keen.", research: 'little' },
      luteal: { text: 'Her usual workouts are fine. Her strength barely changes.', research: 'some' },
      premenstrual: { text: "Whatever she fancies. Exercise can help mood, but don't nag.", research: 'little' },
    },
  },
  {
    id: 'skin',
    group: 'BODY',
    emoji: '🧴',
    name: 'Skin',
    byPhase: {
      menstrual: { text: 'Skin can be dull or spotty.', research: 'some' },
      follicular: { text: 'Skin clearing up.', research: 'some' },
      ovulation: { text: 'Skin is often calmer now. The famous "glow" is too small to see.', research: 'little' },
      luteal: { text: 'Skin starts getting oilier.', research: 'little' },
      premenstrual: { text: "Breakouts are common in women prone to spots. Don't comment.", research: 'some' },
    },
  },
  {
    id: 'jealousy',
    group: 'YOU TWO',
    emoji: '👀',
    name: 'Jealousy',
    byPhase: {
      menstrual: { text: 'Not much of an issue.', research: 'little' },
      follicular: { text: 'Relaxed about it.', research: 'little' },
      ovulation: { text: 'Notices other people more, and can get more jealous of rivals.', research: 'little' },
      luteal: { text: 'Nothing much changes.', research: 'little' },
      premenstrual: { text: 'More likely to read into a late reply or a "like". Text back.', research: 'little' },
    },
  },
];

export const researchLabels = { well: 'Well researched', some: 'Some research', little: 'Little research' };

export const advice = {
  menstrual: {
    do: ['Heat pad and painkillers to hand', 'Her favourite food', 'Take over the chores'],
    avoid: ['Plan big outings', 'Push for sex', 'Comment on her mood'],
  },
  follicular: {
    do: ['Suggest trips and new plans', 'Sort out problems calmly', 'Try something new together'],
    avoid: ['Waste her best week on the sofa'],
  },
  ovulation: {
    do: ['Date night', 'Compliments and flirting', 'Go out and be social'],
    avoid: ["Ignore her when she's dressed up"],
  },
  luteal: { do: ['Cosy nights in', 'Film night, or cook together'], avoid: ['Overbook the calendar'] },
  premenstrual: {
    do: ['Snacks, always', 'Listen and reassure', 'Do the dishes before she asks'],
    avoid: ['Start arguments', 'Criticise', 'Say "you\'re just hormonal"', 'Leave her on read'],
  },
};

export const verdicts = {
  menstrual: 'Keep it low-key. Comfort beats big plans.',
  follicular: 'Green light. Good for trips, big plans and talking things through.',
  ovulation: 'Green light. Best for dates, parties and anything social.',
  luteal: 'Fine for quiet plans. Keep it simple.',
  premenstrual: 'Risky. If it can move, move it: big asks, trips and serious talks go better another week.',
};

export const dateIdeas = {
  menstrual: ['Takeaway and a film on the sofa', 'Her favourite comfort food, cooked by you', 'A slow walk and a hot drink'],
  follicular: ['Plan a trip together', 'Try a new class or activity', "That restaurant she's been on about"],
  ovulation: ['Dress-up dinner out', 'Drinks with friends, then just the two of you', 'Something active: climbing, dancing, a hike'],
  luteal: ['Cook together at home', 'Board games or a series binge', 'A quiet pub or café'],
  premenstrual: ['Her choice, her pace', 'Snacks and a comfort film', 'Run her a bath and make no plans'],
};

export const handbook = [
  {
    id: 'bad-days',
    emoji: '💬',
    title: 'What to say on a bad day',
    body: [
      'Ask, don\'t guess: "Do you want company or space?" Then do what she says, even if it\'s space.',
      'Agree with the feeling, not the facts. "That sounds rubbish" works. "Well, technically…" doesn\'t.',
      'Offer something specific: tea, the washing-up, a takeaway, the hot water bottle. "Let me know if you need anything" hands the work back to her.',
      'Never say "Calm down", "Is it that time?", "You\'re being hormonal" or "You said this last month".',
      'Never use her logs or this app against her in an argument. Not once.',
    ],
  },
  {
    id: 'cycle-or-me',
    emoji: '🤔',
    title: 'Is it the cycle or is it me?',
    body: [
      "If she raises the same complaint in her good weeks too, it's real and it's about you. Sort it.",
      'If something only bothers her in the PMS week, it still bothers her. The cycle turns the volume up; it doesn\'t invent the problem. Talk it through in the good stretch.',
      'Either way, never tell her it\'s her hormones.',
    ],
  },
  {
    id: 'pain',
    emoji: '🔥',
    title: 'When it hurts',
    body: [
      'Ibuprofen or naproxen usually work better for period pain than paracetamol, and work best taken as soon as the pain starts. Pick one, never both, and follow the packet.',
      "They're not for everyone. She shouldn't take them if ibuprofen, naproxen or aspirin has ever given her a reaction. She should check with a pharmacist first if she has asthma, has ever had a stomach ulcer, has heart, kidney or liver problems, has had a stroke, or takes blood thinners. If she's pregnant, trying, or might be, paracetamol is the safer choice.",
      'Heat works about as well: a hot water bottle or heat pad, wrapped in a towel, on her belly or lower back.',
      'Have both ready before she asks, take the chores, and don\'t suggest a run.',
      "If painkillers don't touch it, read the warning signs.",
    ],
  },
  {
    id: 'warning-signs',
    emoji: '🚩',
    title: 'Warning signs worth raising',
    body: [
      "Don't wait for a good week with these. Get medical help now:",
      [
        "Bad pain low in her belly, especially on one side, with a late period or any chance she's pregnant, even if she has a coil. If the pain is sudden and severe, or she also has pain at the tip of her shoulder, feels very dizzy, faints or looks very pale, call an ambulance. The pregnancy may be growing outside the womb.",
        'Bleeding or belly pain after a positive test.',
        'Soaking a pad or tampon every hour for more than two hours, or bleeding and feeling faint.',
        "A sudden high temperature with a rash, vomiting or confusion while she's using a tampon or cup. She should take it out and get help now. If she's confused or struggling to breathe, call an ambulance. It's rare but serious.",
      ],
      'Bring these up, kindly:',
      ["Pain that painkillers don't touch, or that stops her working or going out. It can be endometriosis, which affects about 1 in 10 women and often takes years to get diagnosed.", 'Bleeding through a pad or tampon every couple of hours, or periods longer than 8 days.', "Pain during sex, or any bleeding between periods or after sex, even a few drops. It's usually nothing serious, but it needs checking.", "No period for 3 months when she isn't pregnant, or periods that have become irregular.", 'Deep low mood, rage or hopelessness in the week or two before her period that lifts once it starts, month after month. That can be PMDD, a severe form of PMS that treatment helps.'],
      'How to raise it: pick a good week, not a bad day. Start with "I\'ve noticed… and I\'m worried about you." Offer to go to the doctor with her. Never say "it\'s your hormones".',
      "If she ever talks about not wanting to be here, take it seriously. Ask her straight out if she's thinking about suicide. Asking doesn't put the idea in her head. Stay with her and get help that same day, from a doctor or a crisis line (findahelpline.com lists them by country). If she's in danger now, call emergency services.",
    ],
  },
  {
    id: 'late',
    emoji: '⏳',
    title: 'Late period or pregnancy scare',
    body: [
      'A few days late is common. Stress, illness, travel and big changes in sleep or weight can all push a period back.',
      "If there's any chance she's pregnant, a test is reliable from the day her period was due, or 3 weeks after the sex in question. If it's negative and her period still hasn't come, test again in a few days.",
      "If she could be pregnant and has bad pain low in her belly, or feels faint, don't wait. Read the warning signs.",
      "Stay calm and stay with her. Ask what she needs. This isn't the moment to make it about you.",
      "If a condom split or she missed pills, act fast. The morning-after pill works best the sooner she takes it, within 3 or 5 days depending on the type. A copper coil fitted within 5 days works best of all. A pharmacy or sexual health clinic can help. What she does is up to her, so offer to go with her.",
    ],
  },
  {
    id: 'pcos',
    emoji: '🌀',
    title: 'If she has PCOS',
    body: [
      'PCOS is a common hormone condition. Somewhere around 1 in 10 women have it, and many don\'t know. Some doctors now call it PMOS.',
      'It often means periods that come late, rarely or not at all. It can also bring acne, extra hair on her face or body, thinner hair on her head, and tiredness.',
      "So don't trust the dates in this app too much, and don't tell her she's late. Long gaps may just be how her cycle works.",
      'She can still get pregnant, and at times nobody can predict. It can take longer when you want it to, but there is treatment.',
      "If she goes 3 months without a period and isn't pregnant, it's worth a doctor. Long gaps over the years can affect the lining of her womb, and that's treatable too.",
      'Never comment on her weight, skin or hair. She has already noticed.',
    ],
  },
  {
    id: 'perimenopause',
    emoji: '🍂',
    title: 'When her periods start to change for good',
    body: [
      'Perimenopause is the run-up to her last period. Most women reach menopause between 45 and 55, and the changes can start years earlier.',
      'Usually her periods change first: closer together, further apart, heavier or lighter. Hot flushes, night sweats, bad sleep, low mood, worry and brain fog are all common too.',
      "The dates here get rough at this stage. A long gap doesn't have to mean anything is wrong.",
      "She can still get pregnant. The advice is to keep using contraception for 2 years after her last period if she's in her 40s, or 1 year if she's 50 or over.",
      "If she bleeds after 12 months without a period, she should see a doctor, even if it's only a little. It usually isn't serious, but it needs checking.",
      'There are good treatments, so she doesn\'t have to put up with it. Keep the bedroom cool, take over when she hasn\'t slept, and leave the "change of life" jokes alone.',
    ],
  },
  {
    id: 'trying',
    emoji: '👶',
    title: 'When you\'re trying for a baby',
    body: [
      "Sex every 2 or 3 days all through her cycle is enough. You don't have to hit one perfect day, and the ovulation day here is only a guess.",
      'Give it time. If she\'s under 40, more than 8 in 10 couples get there within a year.',
      'She should take 400 micrograms of folic acid a day, ideally from 3 months before you start until 12 weeks pregnant. Some women need a stronger dose, so ask a doctor or pharmacist.',
      'Your half counts too. Smoking and heavy drinking both harm sperm, so cut them out together.',
      "See a doctor after a year without luck. Go sooner if she's 36 or over, if her periods are irregular or missing, or if either of you has a condition that could affect it. Get checked together.",
      "When her period comes, don't say \"next month, then\". Give her a hug and keep the evening free. And don't let sex turn into an appointment.",
    ],
  },
  {
    id: 'loss',
    emoji: '🤍',
    title: 'If you lose a pregnancy',
    body: [
      "It's nobody's fault. It often happens because the pregnancy wasn't developing as it should, and that isn't down to something she did.",
      'Say "I\'m so sorry" and "I\'m here". Don\'t say "at least it was early", "it wasn\'t meant to be" or "we can try again".',
      'Bleeding can last up to 2 weeks, with cramps for the first few days. Take over the house, the calls and the questions from family.',
      ['Call an ambulance if she soaks a pad soon after putting it on, has severe belly pain or pain at the tip of her shoulder, or feels faint.', 'Get medical help the same day for a high temperature, or for bleeding or pain that gets worse.'],
      "Her period can take up to 8 weeks to come back, but she can get pregnant before then. Trying again, or not, is for when you both feel ready.",
      "You've lost something too. Talk to someone. If either of you is still really low after a couple of weeks, see a doctor.",
      "In this app, you can switch off pregnancy mode in Settings. You don't have to give a reason.",
    ],
  },
];

export const inAMood = {
  say: [
    '"Rough day? Do you want company or space?"',
    '"That sounds rubbish. I\'m on your side."',
    '"What can I take off your plate?"',
    'Or nothing at all. Just listen.',
  ],
  avoid: [
    '"Calm down."',
    '"Is it that time of the month?"',
    '"You said this last month."',
    "Fixing it before she's finished talking.",
  ],
};

export const moods = [
  { id: 'happy', emoji: '😄', label: 'Happy' },
  { id: 'affectionate', emoji: '🥰', label: 'Affectionate' },
  { id: 'fine', emoji: '🙂', label: 'Fine' },
  { id: 'tired', emoji: '😴', label: 'Tired' },
  { id: 'sensitive', emoji: '🥺', label: 'Sensitive' },
  { id: 'sad', emoji: '😢', label: 'Sad' },
  { id: 'anxious', emoji: '😟', label: 'Anxious' },
  { id: 'irritable', emoji: '😤', label: 'Irritable' },
  { id: 'angry', emoji: '😡', label: 'Angry' },
];

export const symptoms = [
  { id: 'cramps', emoji: '🤕', label: 'Cramps' },
  { id: 'headache', emoji: '🤯', label: 'Headache' },
  { id: 'bloating', emoji: '🎈', label: 'Bloating' },
  { id: 'cravings', emoji: '🍫', label: 'Cravings' },
  { id: 'breasts', emoji: '💗', label: 'Tender breasts' },
  { id: 'skin', emoji: '🫧', label: 'Breakouts' },
  { id: 'back', emoji: '🦴', label: 'Back pain' },
  { id: 'energy', emoji: '🔋', label: 'Low energy' },
  { id: 'cant_sleep', emoji: '🌙', label: 'Poor sleep' },
  { id: 'nausea', emoji: '🤢', label: 'Nausea' },
  { id: 'migraine', emoji: '⚡', label: 'Migraine' },
  { id: 'diarrhoea', emoji: '🚽', label: 'Diarrhoea' },
  { id: 'high_drive', emoji: '🔥', label: 'Higher sex drive' },
  { id: 'low_drive', emoji: '❄️', label: 'Lower sex drive' },
];

// Symptoms only My Cycle offers. They show in what she logged, and he can't log them himself.
export const herSymptoms = [
  { id: 'anxious', emoji: '😰', label: 'Anxious' },
  { id: 'constipation', emoji: '🪨', label: 'Constipation' },
  { id: 'discharge', emoji: '💧', label: 'Unusual discharge' },
  { id: 'hot_flushes', emoji: '🥵', label: 'Hot flushes' },
  { id: 'night_sweats', emoji: '💦', label: 'Night sweats' },
  { id: 'brain_fog', emoji: '🌫️', label: 'Brain fog' },
  { id: 'joint_pain', emoji: '🦵', label: 'Joint pain' },
  { id: 'dryness', emoji: '🏜️', label: 'Vaginal dryness' },
  { id: 'palpitations', emoji: '💓', label: 'Racing heart' },
];

export const remedies = [
  { id: 'heat', emoji: '♨️', label: 'Heat' },
  { id: 'painkillers', emoji: '💊', label: 'Painkillers' },
  { id: 'rest', emoji: '🛋️', label: 'Rest' },
  { id: 'movement', emoji: '🚶', label: 'Moving about' },
  { id: 'bath', emoji: '🛁', label: 'Bath or shower' },
  { id: 'massage', emoji: '💆', label: 'Massage' },
  { id: 'food', emoji: '🍲', label: 'Food or drink' },
];

export const cravings = [
  { id: 'chocolate', emoji: '🍫', label: 'Chocolate' },
  { id: 'sweet', emoji: '🍬', label: 'Sweets' },
  { id: 'salty', emoji: '🍟', label: 'Salty' },
  { id: 'carbs', emoji: '🍕', label: 'Carbs' },
  { id: 'cheesy', emoji: '🧀', label: 'Cheesy' },
  { id: 'spicy', emoji: '🌶️', label: 'Spicy' },
  { id: 'icecream', emoji: '🍦', label: 'Ice cream' },
  { id: 'warm', emoji: '🍜', label: 'Warm food' },
  { id: 'fizzy', emoji: '🥤', label: 'Fizzy drinks' },
  { id: 'fruit', emoji: '🍓', label: 'Fruit' },
];

export const typicalCravings = {
  menstrual: { cravings: ['chocolate', 'warm', 'carbs'], tip: 'Comfort food. A warm meal and a bar of chocolate never lose.' },
  follicular: { cravings: ['fruit', 'spicy', 'fizzy'], tip: "Appetite is calm. These picks are a guess until you've logged a few." },
  ovulation: { cravings: ['fruit', 'spicy', 'icecream'], tip: "Appetite often dips a little. These picks are a guess until you've logged a few." },
  luteal: { cravings: ['carbs', 'cheesy', 'sweet'], tip: 'Hunger is creeping up. Keep the cupboard stocked.' },
  premenstrual: { cravings: ['chocolate', 'salty', 'sweet'], tip: 'Peak craving season. Chocolate and crisps are diplomacy.' },
};

export const training = {
  menstrual: {
    today: 'Maintenance only. Reward what she keeps up.',
    focus: "Maintenance. She's tired and may be in pain, so don't add anything new. Keep the rituals you already have.",
    rewards: 'Looking after her is a given this week, whatever she does: heat pad, painkillers, rest. Rewards are the extras on top, tied to the rule she kept: "Good girl for texting when you got home. I got you your favourite."',
    tasks: 'Small and easy. Rest can be the order: "Bed by ten tonight."',
    corrections: 'Keep them light or skip them. On pain days a correction lands as real hurt, not play.',
    inBed: "Gentle, if anything. Her desire is usually lower and cramps or a sore back can make rough play hurt for real. Some women want sex more during or just after their period, so let her lead. Nothing new this week. Holding her and a back rub can be enough.",
    care: "She's tired and sore, so being looked after is what makes her feel safe this week. Take the chores off her, keep the heat pad and painkillers to hand, and let her rest without feeling she owes you anything. After anything you do together, stay close and tell her she did well.",
  },
  follicular: {
    today: 'Good week to bring in a new rule.',
    focus: "The best week to bring in something new. Her mood is often at its steadiest, and she may be more up for new things.",
    rewards: "Praise straight after, saying exactly what it's for. Plans she'd enjoy work well too, like a day out or somewhere new to eat.",
    tasks: 'One new rule, started small. "Text me when you\'re on your way home" comes before "check in three times a day".',
    corrections: "She takes them best this week. Don't push her so far that she stops enjoying it.",
    inBed: "Her desire often picks up now, so this is a good week to bring in something new. Talk about it first, outside the bedroom, and start with a small version. Watch how she responds and build from there over the next few weeks.",
    care: "She's at her steadiest, so this is the week to talk. Ask her how the dynamic feels, what she likes and what she'd change, and listen without defending yourself. Knowing she can tell you anything is what makes her feel secure enough to go further.",
  },
  ovulation: {
    today: "Good week for praise and play, if she's up for it.",
    focus: "Practice and play. A lot of women feel more confident and keen around now. See if she's one of them.",
    rewards: "Go big on attention and praise. Tell her she looks good, and tell her she's being good.",
    tasks: 'You can be bolder and more playful. A good week for a scene or telling her what to wear.',
    corrections: "Same as any other week. Don't put pushback down to her cycle. If you're not sure it's play, stop and ask.",
    inBed: "Desire often peaks around now, but not for every woman, so go by her and not the calendar. If she's keen, it's a good week to play with what you've already agreed. Build up slowly, and if you can't tell play from a real no, stop and ask.",
    care: 'Give her your full attention, with your phone away. Tell her what you love about her as well as what she did well. Feeling wanted and chosen is what makes her feel safe this week.',
  },
  luteal: {
    today: 'Make the new rule routine.',
    focus: "Make the new rule routine. She's calmer and likes routine in this phase, which suits repetition.",
    rewards: 'Quieter ones: a cosy night in, cuddles, a "good girl" when she keeps the rule without being told.',
    tasks: "Repeat what you started. Don't add more.",
    corrections: 'Small things start to land harder now. Keep them short and calm.',
    inBed: "Her desire starts to drop, and cuddling often appeals more than sex. Slow down. Stick to what you both already know she likes, and don't introduce anything new. If she's not in the mood, a night in together still keeps you close.",
    care: "She's calmer and turning inward, and routine comforts her now. Keep your rituals predictable: the same goodnight, the same check-in. A quiet evening together on the sofa counts. Towards the end of the phase small things land harder, so choose your words gently.",
  },
  premenstrual: {
    today: 'Hold steady. No new rules, and go easy on corrections.',
    focus: "Hold steady. She's at her most sensitive and hardest on herself. No new rules.",
    rewards: 'Reassurance, plus praise for anything she keeps up. Lower the bar and reward her for clearing it. Snacks help.',
    tasks: 'Only easy, familiar ones.',
    corrections: "Go very easy, or save them for next week. She's already harder on herself than usual, so a correction lands as criticism. Never correct a mood.",
    inBed: "Gentle, or not at all. Bloating and sore breasts make her body tender, and she's harder on herself about how she looks. Tell her she looks good, and keep your hands off the sore spots. Don't take a \"no\" personally. Rough play and new things can wait until after her period.",
    care: "This is when she needs you most. Reassure her often, in plain words: you love her, you're not going anywhere, and she's still your good girl. If she snaps, don't take it personally and don't punish it. She may swing between wanting you close and wanting space, so ask which she needs. After any scene, hold her and check in, then check again the next day.",
  },
};
