export const phases = {
  menstrual: { name: 'Menstrual', emoji: '🩸', summary: 'Low battery. Comfort mode.' },
  follicular: { name: 'Follicular', emoji: '🌱', summary: 'Energy and mood on the way up. The good stretch.' },
  ovulation: { name: 'Ovulation', emoji: '✨', summary: 'Often her most energetic, confident and keen.' },
  luteal: { name: 'Luteal', emoji: '🌙', summary: 'Calmer and slower. Starting to run out of steam.' },
  premenstrual: { name: 'PMS', emoji: '⚠️', summary: 'Shorter fuse, more sensitive. Tread carefully.' },
};

export const outlook = {
  menstrual: { feeling: 'Low battery.', tip: 'Comfort mode: warm food, heat pad, zero drama.' },
  follicular: { feeling: 'The good stretch.', tip: "She's upbeat and easygoing. Pitch that trip now." },
  ovulation: { feeling: 'Top energy and confidence.', tip: 'Book the date night.' },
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
      follicular: { text: 'Her energy builds day by day, and she feels lighter.', research: 'some' },
      ovulation: { text: 'The most energetic days of the cycle for a lot of women.', research: 'some' },
      luteal: { text: "Energy dips. She runs hot this week, so don't fight her over the duvet.", research: 'some' },
      premenstrual: { text: 'Bloating, sore breasts, headaches and heavy legs.', research: 'well' },
    },
  },
  {
    id: 'sex',
    group: 'YOU TWO',
    emoji: '🔥',
    name: 'Sex & desire',
    byPhase: {
      menstrual: { text: 'Usually lower, though some women want it more during or just after.', research: 'some' },
      follicular: { text: "She's getting keener. Notice.", research: 'some' },
      ovulation: { text: 'Peak desire for a lot of women. Make the most of it.', research: 'well' },
      luteal: { text: 'Desire drops off. Cuddles over sex.', research: 'some' },
      premenstrual: { text: 'Often low. Bloating and sore breasts don\'t help. If she says no, don\'t take it personally.', research: 'some' },
    },
  },
  {
    id: 'appetite',
    group: 'BODY',
    emoji: '🍫',
    name: 'Appetite',
    byPhase: {
      menstrual: { text: 'Comfort food, warm food, chocolate.', research: 'some' },
      follicular: { text: 'Appetite normal or lower. The easiest time to eat healthily.', research: 'some' },
      ovulation: { text: 'Appetite at its lowest for many women.', research: 'some' },
      luteal: { text: 'She gets hungrier. Her body burns a bit more energy now.', research: 'well' },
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
      luteal: { text: 'Calmer and more inward. Small things start to land harder.', research: 'some' },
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
      luteal: { text: 'Slowly shrinking.', research: 'some' },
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
      ovulation: { text: 'Feels her most attractive, and may dress up more.', research: 'little' },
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
    byPhase: {
      menstrual: { text: 'Comfort-driven: treats, takeaway, "I deserve this" buys.', research: 'little' },
      follicular: {
        text: 'More up for new things and saying yes to plans, but still thinks it through.',
        research: 'little',
      },
      ovulation: {
        text: 'Her most adventurous. More likely to say yes on a whim, take a risk or try something new.',
        research: 'little',
      },
      luteal: { text: 'Back to careful and routine.', research: 'little' },
      premenstrual: {
        text: 'Most likely to impulse buy: retail therapy, "treat myself", snap decisions to feel better. Not the week to pitch something big that needs a clear-headed yes.',
        research: 'little',
      },
    },
  },
  {
    id: 'openness',
    group: 'SAYING YES',
    emoji: '🗺️',
    name: 'Openness to plans',
    byPhase: {
      menstrual: { text: 'Not much appetite for plans. Suggest something easy and cosy.', research: 'some' },
      follicular: { text: "Best time to suggest trips, new activities or big changes. She's more curious and open.", research: 'some' },
      ovulation: { text: 'Up for going out and trying things. Great for dates.', research: 'some' },
      luteal: { text: 'Prefers routine and staying in.', research: 'little' },
      premenstrual: { text: "Least open. New ideas can feel like pressure. If it isn't urgent, wait a week.", research: 'some' },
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
      ovulation: { text: 'Confident, and may take a bit more risk.', research: 'little' },
      luteal: { text: 'Steady and detail-focused.', research: 'little' },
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
      menstrual: { text: 'Wants comfort: blankets, a hot water bottle, being looked after.', research: 'some' },
      follicular: { text: 'Sociable. Wants to see friends and go out.', research: 'some' },
      ovulation: { text: 'Most affectionate and flirty. Wants your attention.', research: 'some' },
      luteal: { text: 'Homebody mode. Quiet nights in.', research: 'some' },
      premenstrual: {
        text: 'Can swing from "hold me" to "leave me alone" in the same hour. Ask which one she needs.',
        research: 'some',
      },
    },
  },
  {
    id: 'conflict',
    group: 'YOU TWO',
    emoji: '🗣️',
    name: 'Conflict',
    byPhase: {
      menstrual: { text: 'Skip heavy talks on painful days.', research: 'some' },
      follicular: { text: 'Best window to talk through problems calmly.', research: 'some' },
      ovulation: { text: "Good for talking things through. She's more forgiving.", research: 'little' },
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
      follicular: { text: 'Takes stress in her stride.', research: 'some' },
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
      menstrual: { text: "Gentle walks and stretching. Don't push the gym.", research: 'some' },
      follicular: { text: 'She may feel up for harder workouts, though her strength barely changes across the month.', research: 'little' },
      ovulation: { text: "Good for active dates if she's keen.", research: 'little' },
      luteal: { text: 'Steady stuff. Nothing heroic.', research: 'little' },
      premenstrual: { text: "Lighter activity. Exercise can help mood, but don't nag.", research: 'some' },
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
      ovulation: { text: 'The "glow": skin often at its best.', research: 'some' },
      luteal: { text: 'Skin starts getting oilier.', research: 'some' },
      premenstrual: { text: "Breakouts are common, especially on the chin and jaw. Don't comment.", research: 'well' },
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
      luteal: { text: 'Secure, maybe a bit clingy.', research: 'little' },
      premenstrual: { text: 'More likely to read into a late reply or a "like". Text back.', research: 'some' },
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
      'Ibuprofen or naproxen work better for period pain than paracetamol, and work best taken as soon as the pain starts, not once it\'s bad. Some people can\'t take them, for example with certain stomach problems or asthma, so check with her.',
      'Heat works about as well: a hot water bottle or heat pad on her belly or lower back.',
      'Have both ready before she asks, take the chores, and don\'t suggest a run.',
      "If painkillers don't touch it, read the warning signs.",
    ],
  },
  {
    id: 'warning-signs',
    emoji: '🚩',
    title: 'Warning signs worth raising',
    body: [
      'Bring it up, kindly, if you notice any of these:',
      ["Pain that painkillers don't touch, or that stops her working or going out. It can be endometriosis, which affects about 1 in 10 women and often takes years to get diagnosed.", 'Bleeding through a pad or tampon every hour or two, or periods longer than 8 days.', 'Pain during sex, or bleeding between periods or after sex.', 'Deep low mood, rage or hopelessness in the week or two before her period that lifts once it starts, month after month. That can be PMDD, a severe form of PMS that treatment helps.'],
      'How to raise it: pick a good week, not a bad day. Start with "I\'ve noticed… and I\'m worried about you." Offer to go to the doctor with her. Never say "it\'s your hormones".',
      'If she ever talks about not wanting to be here, take it seriously and help her get help that same day.',
    ],
  },
  {
    id: 'late',
    emoji: '⏳',
    title: 'Late period or pregnancy scare',
    body: [
      'A few days late is common. Stress, illness, travel and big changes in sleep or weight can all push a period back.',
      "If there's any chance she's pregnant, a test is reliable from the day her period was due, or 3 weeks after the sex in question.",
      "Stay calm and stay with her. Ask what she needs. This isn't the moment to make it about you.",
      'If a condom split or she missed pills, the morning-after pill works best the sooner she takes it, and a copper coil fitted within 5 days is the most effective emergency option. A pharmacy or sexual health clinic can help.',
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
  follicular: { cravings: ['fruit', 'spicy', 'fizzy'], tip: 'Appetite is calm. Lighter, fresher food goes down well.' },
  ovulation: { cravings: ['fruit', 'spicy', 'icecream'], tip: 'Appetite at its lowest. She may skip snacks altogether.' },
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
    focus: "The best week to bring in something new. Her mood is at its most stable and she's open to new things.",
    rewards: "Praise straight after, saying exactly what it's for. Plans she'd enjoy work well too, like a day out or somewhere new to eat.",
    tasks: 'One new rule, started small. "Text me when you\'re on your way home" comes before "check in three times a day".',
    corrections: "She takes them best this week. Don't push her so far that she stops enjoying it.",
    inBed: "Her desire is building and she's open to new things, so this is the week to bring in something new. Talk about it first, outside the bedroom, and start with a small version. Watch how she responds and build from there over the next few weeks.",
    care: "She's at her steadiest, so this is the week to talk. Ask her how the dynamic feels, what she likes and what she'd change, and listen without defending yourself. Knowing she can tell you anything is what makes her feel secure enough to go further.",
  },
  ovulation: {
    today: 'Praise lands hardest now. Use it.',
    focus: 'Practice and play. Her energy, confidence and desire are at their highest.',
    rewards: "Attention and praise land hardest now, because she wants to be noticed. Tell her she looks good, and tell her she's being good.",
    tasks: 'You can be bolder and more playful. A good week for a scene or telling her what to wear.',
    corrections: "Fine, but she's playful and may push back for fun. Treat that as play, not defiance.",
    inBed: "Her desire is at its highest, and so is her confidence. You can be rougher and bolder this week, and she's more likely to enjoy it. Try what you introduced last week at full strength. She'll often push back for fun, so read the difference between play and a real stop.",
    care: 'She wants to be noticed. Give her your full attention, with your phone away. Tell her what you love about her as well as what she did well. Feeling wanted and chosen is what makes her feel safe this week.',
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
