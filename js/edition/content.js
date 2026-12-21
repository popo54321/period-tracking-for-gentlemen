export const phases = {
  menstrual: { name: 'Menstrual', emoji: '🩸', summary: 'Low battery. Comfort mode.' },
  follicular: { name: 'Follicular', emoji: '🌱', summary: 'Energy and mood climbing. The good stretch.' },
  ovulation: { name: 'Ovulation', emoji: '✨', summary: 'Top energy, confidence and desire.' },
  luteal: { name: 'Luteal', emoji: '🌙', summary: 'Calmer and slower. Starting to tire.' },
  premenstrual: { name: 'PMS', emoji: '⚠️', summary: 'Shorter fuse, more sensitive. Tread gently.' },
};

export const outlook = {
  menstrual: { feeling: 'Low battery.', tip: 'Comfort mode: warm food, heat pad, zero drama.' },
  follicular: { feeling: 'The good stretch.', tip: 'Upbeat and easygoing. Pitch that trip.' },
  ovulation: { feeling: 'Top energy and confidence.', tip: 'Book the date night.' },
  luteal: { feeling: 'Slowing down.', tip: 'Cosy nights in beat big plans.' },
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
      menstrual: { text: 'Tired, heavier, cramps and back pain common.', research: 'well' },
      follicular: { text: 'Energy rises day by day. Feels lighter.', research: 'some' },
      ovulation: { text: 'Highest energy of the cycle for many women.', research: 'some' },
      luteal: { text: 'Energy dips. Body temperature slightly up, may feel warm.', research: 'some' },
      premenstrual: { text: 'Bloating, sore breasts, headaches, heavy legs.', research: 'well' },
    },
  },
  {
    id: 'sex',
    group: 'YOU TWO',
    emoji: '🔥',
    name: 'Sex & desire',
    byPhase: {
      menstrual: { text: 'Usually lower, though some women feel more desire during or just after.', research: 'some' },
      follicular: { text: 'Desire building.', research: 'some' },
      ovulation: { text: 'Highest desire of the cycle for many women. More flirty, notices attraction more.', research: 'well' },
      luteal: { text: 'Desire drops off. More into cuddling than sex.', research: 'some' },
      premenstrual: { text: 'Often low; bloating and sore breasts don\'t help. Don\'t take a "no" personally.', research: 'some' },
    },
  },
  {
    id: 'appetite',
    group: 'BODY',
    emoji: '🍫',
    name: 'Appetite',
    byPhase: {
      menstrual: { text: 'Comfort food, warm food, chocolate.', research: 'some' },
      follicular: { text: 'Appetite normal or lower. Easiest time to eat healthily.', research: 'some' },
      ovulation: { text: 'Appetite at its lowest for many women.', research: 'some' },
      luteal: { text: 'Hunger increases; the body burns a little more energy now.', research: 'some' },
      premenstrual: { text: 'Strong cravings: sweet, salty, carbs. Hungry = angrier. Keep snacks nearby.', research: 'well' },
    },
  },
  {
    id: 'emotions',
    group: 'HER MOOD',
    emoji: '💧',
    name: 'Emotions',
    byPhase: {
      menstrual: {
        text: 'Relief that the run-up is over, but tired and low. Mood usually lifts after day 2–3.',
        research: 'some',
      },
      follicular: { text: 'Most stable and positive mood. Shrugs things off easily.', research: 'some' },
      ovulation: { text: 'Upbeat and outgoing.', research: 'some' },
      luteal: { text: 'Calmer, more inward. Small things start to land harder.', research: 'some' },
      premenstrual: { text: 'Most sensitive. Cries more easily, mood swings, feels things more intensely.', research: 'well' },
    },
  },
  {
    id: 'patience',
    group: 'HER MOOD',
    emoji: '🧨',
    name: 'Patience',
    byPhase: {
      menstrual: { text: 'Patience low on heavy or painful days.', research: 'some' },
      follicular: { text: 'Patience high.', research: 'some' },
      ovulation: { text: 'Patience high.', research: 'some' },
      luteal: { text: 'Slowly shrinking.', research: 'some' },
      premenstrual: {
        text: 'Shortest fuse. Habits she ignores all month (dishes, loud chewing, lateness) suddenly matter.',
        research: 'well',
      },
    },
  },
  {
    id: 'self',
    group: 'HER MOOD',
    emoji: '🪞',
    name: 'Self-worth',
    byPhase: {
      menstrual: { text: 'May feel unattractive and puffy. Compliments help.', research: 'some' },
      follicular: { text: 'Confidence returning.', research: 'some' },
      ovulation: { text: 'Feels most attractive; dresses up more, more likely to post photos.', research: 'some' },
      luteal: { text: 'Confidence steady to slipping.', research: 'little' },
      premenstrual: {
        text: 'More self-critical: worries about weight, looks, work, the relationship. Reassurance goes a long way.',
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
        text: 'More up for trying new things and saying yes to plans, but still thinks it through.',
        research: 'little',
      },
      ovulation: {
        text: 'Most adventurous. More likely to say yes on a whim, take risks or try something new.',
        research: 'little',
      },
      luteal: { text: 'Back to cautious and routine.', research: 'little' },
      premenstrual: {
        text: 'Most likely to impulse buy: retail therapy, "treat myself", snap decisions to feel better. Not the time to pitch something big you need a sober yes to.',
        research: 'some',
      },
    },
  },
  {
    id: 'openness',
    group: 'SAYING YES',
    emoji: '🗺️',
    name: 'Openness to plans',
    byPhase: {
      menstrual: { text: 'Low appetite for plans. Suggest easy, cosy things.', research: 'some' },
      follicular: { text: 'Best time to suggest trips, new activities or big changes. More curious and open.', research: 'some' },
      ovulation: { text: 'Up for going out and trying things. Great for dates.', research: 'some' },
      luteal: { text: 'Prefers routine and staying in.', research: 'little' },
      premenstrual: { text: "Least open. New ideas can feel like pressure. Wait a week if it isn't urgent.", research: 'some' },
    },
  },
  {
    id: 'thinking',
    group: 'SAYING YES',
    emoji: '🧠',
    name: 'Thinking & decisions',
    note: 'Research finds no real change in reasoning, memory or intelligence across the cycle. What changes is mood, and mood colours how things feel.',
    byPhase: {
      menstrual: { text: 'Thinking is clear, but tiredness and pain can make focus harder.', research: 'some' },
      follicular: { text: 'Focused and motivated. Good time to plan and decide things together.', research: 'little' },
      ovulation: { text: 'Confident; may take a bit more risk.', research: 'little' },
      luteal: { text: 'Steady, detail-focused.', research: 'little' },
      premenstrual: {
        text: 'Logic is the same, but emotions are louder. Arguing with "facts" won\'t help; listening will. Some women report brain fog.',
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
      follicular: { text: 'Reactions in proportion.', research: 'some' },
      ovulation: { text: 'Reactions in proportion, maybe more playful.', research: 'little' },
      luteal: { text: 'Starting to take things more personally.', research: 'little' },
      premenstrual: {
        text: 'Strongest reactions. Her feelings are real even if the trigger looks small. Never say "is it your period?".',
        research: 'well',
      },
    },
  },
  {
    id: 'closeness',
    group: 'YOU TWO',
    emoji: '🫂',
    name: 'Closeness',
    byPhase: {
      menstrual: { text: 'Wants comfort: blankets, hot water bottle, being looked after.', research: 'some' },
      follicular: { text: 'Sociable; wants to see friends and go out.', research: 'some' },
      ovulation: { text: 'Most affectionate and flirty. Wants attention.', research: 'some' },
      luteal: { text: 'Home-body mode. Quiet nights in.', research: 'some' },
      premenstrual: {
        text: 'Can swing between "hold me" and "leave me alone" in the same hour. Ask which she needs.',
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
      menstrual: { text: 'Avoid heavy talks on painful days.', research: 'some' },
      follicular: { text: 'Best window to discuss problems calmly.', research: 'some' },
      ovulation: { text: 'Good for talking things through; more forgiving.', research: 'little' },
      luteal: { text: 'OK, but keep it short.', research: 'little' },
      premenstrual: {
        text: "Worst window to start serious talks. If she raises something: listen, don't defend or fix. Save your complaints for later.",
        research: 'well',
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
      follicular: { text: 'Normal spending.', research: 'little' },
      ovulation: { text: 'More spending on clothes, beauty and looks in some studies.', research: 'some' },
      luteal: { text: 'Normal to rising.', research: 'little' },
      premenstrual: { text: 'More impulse buying. Sales and online shopping hit harder.', research: 'some' },
    },
  },
  {
    id: 'stress',
    group: 'HER MOOD',
    emoji: '🌀',
    name: 'Stress',
    byPhase: {
      menstrual: { text: 'Moderate; physical discomfort adds to it.', research: 'some' },
      follicular: { text: 'Handles stress best.', research: 'some' },
      ovulation: { text: 'Handles stress well.', research: 'little' },
      luteal: { text: 'Stress tolerance falling.', research: 'little' },
      premenstrual: { text: 'Worries more, overthinks, feels overwhelmed sooner.', research: 'well' },
    },
  },
  {
    id: 'sleep',
    group: 'BODY',
    emoji: '🛌',
    name: 'Sleep',
    byPhase: {
      menstrual: { text: 'Pain can disturb sleep; may need more of it.', research: 'some' },
      follicular: { text: 'Sleeps well.', research: 'some' },
      ovulation: { text: 'Sleeps well.', research: 'little' },
      luteal: { text: 'Feels warmer at night; sleep can get lighter.', research: 'some' },
      premenstrual: { text: 'Worst sleep for many women: restless, wakes up, tired in the day.', research: 'some' },
    },
  },
  {
    id: 'exercise',
    group: 'BODY',
    emoji: '🏃',
    name: 'Exercise',
    byPhase: {
      menstrual: { text: "Gentle walks, stretching. Don't push the gym.", research: 'some' },
      follicular: { text: 'Great time for hard workouts and trying new sports.', research: 'some' },
      ovulation: { text: 'Strongest; good for active dates.', research: 'little' },
      luteal: { text: 'Moderate exercise.', research: 'little' },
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
      follicular: { text: 'Skin clearing.', research: 'some' },
      ovulation: { text: '"Glow": skin often at its best.', research: 'some' },
      luteal: { text: 'Oilier skin starting.', research: 'some' },
      premenstrual: { text: "Breakouts common, especially chin and jaw. Don't comment.", research: 'well' },
    },
  },
  {
    id: 'jealousy',
    group: 'YOU TWO',
    emoji: '👀',
    name: 'Jealousy',
    byPhase: {
      menstrual: { text: 'Low to moderate.', research: 'little' },
      follicular: { text: 'Secure.', research: 'little' },
      ovulation: { text: 'Notices other people more, and can be more jealous of rivals.', research: 'little' },
      luteal: { text: 'Secure to slightly clingy.', research: 'little' },
      premenstrual: { text: 'More likely to read too much into a late reply or a "like". Text back.', research: 'some' },
    },
  },
];

export const researchLabels = { well: 'Well researched', some: 'Some research', little: 'Little research' };

export const advice = {
  menstrual: {
    do: ['Heat pad and painkillers on hand', 'Her favourite food', 'Take over chores'],
    avoid: ['Plan big outings', 'Push for sex', 'Comment on her mood'],
  },
  follicular: {
    do: ['Suggest trips and new plans', 'Sort out problems calmly', 'Try something new together'],
    avoid: ['Waste it on routine'],
  },
  ovulation: {
    do: ['Date night', 'Compliments and flirting', 'Go out and be social'],
    avoid: ["Ignore her when she's dressed up"],
  },
  luteal: { do: ['Cosy nights in', 'Films, cook together'], avoid: ['Overbook the calendar'] },
  premenstrual: {
    do: ['Snacks, always', 'Listen and reassure', 'Do the dishes before she asks'],
    avoid: ['Start arguments', 'Criticise', 'Say "you\'re just hormonal"', 'Leave her on read'],
  },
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
  ovulation: { cravings: ['fruit', 'spicy', 'icecream'], tip: 'Appetite at its lowest. She may skip the snacks entirely.' },
  luteal: { cravings: ['carbs', 'cheesy', 'sweet'], tip: 'Hunger is creeping up. Keep the cupboard stocked.' },
  premenstrual: { cravings: ['chocolate', 'salty', 'sweet'], tip: 'Peak craving season. Chocolate and crisps are diplomacy.' },
};
