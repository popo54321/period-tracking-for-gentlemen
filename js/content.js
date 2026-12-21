/* WATCHOUT! — all text content. Edit here to change wording.
 * Evidence: S = Strong, M = Moderate, W = Weak.
 * Order of each `t` array: [period, fresh, peak, settling, watchout]
 */
(function (root) {
  'use strict';

  const PHASE_INFO = {
    period:   { name: 'Period',      emoji: '🩸', short: 'Low battery. Comfort mode.',
                outlook: 'Tired and tender. Comfort beats plans.' },
    fresh:    { name: 'Fresh start', emoji: '🌱', short: 'Energy and mood climbing. The good stretch.',
                outlook: 'Upbeat and open. Good days ahead.' },
    peak:     { name: 'Peak',        emoji: '✨', short: 'Top energy, confidence and desire.',
                outlook: 'Confident, social, flirty.' },
    settling: { name: 'Settling',    emoji: '🌙', short: 'Calmer, slowing down, starting to tire.',
                outlook: 'Calm, home-body mode. Patience starting to thin.' },
    watchout: { name: 'WATCHOUT!',   emoji: '⚠️', short: 'Shorter fuse, more sensitive. Tread gently.',
                outlook: 'Sensitive, shorter fuse. Snacks and patience.' },
  };

  const CATEGORIES = [
    { id: 'energy', emoji: '🔋', group: 'BODY', icon: '⚡', name: 'Energy', t: [
      ['Tired, heavier, cramps and back pain common.', 'S'],
      ['Energy rises day by day. Feels lighter.', 'M'],
      ['Highest energy of the cycle for many women.', 'M'],
      ['Energy dips. Body temperature slightly up, may feel warm.', 'M'],
      ['Bloating, sore breasts, headaches, heavy legs.', 'S'],
    ]},
    { id: 'sex', group: 'YOU TWO', icon: '🔥', name: 'Sex & desire', t: [
      ['Usually lower, though some women feel more desire during or just after.', 'M'],
      ['Desire building.', 'M'],
      ['Highest desire of the cycle for many women. More flirty, notices attraction more.', 'S'],
      ['Desire drops off. More into cuddling than sex.', 'M'],
      ['Often low; bloating and sore breasts don\'t help. Don\'t take a "no" personally.', 'M'],
    ]},
    { id: 'appetite', group: 'BODY', icon: '🍫', name: 'Appetite', t: [
      ['Comfort food, warm food, chocolate.', 'M'],
      ['Appetite normal or lower. Easiest time to eat healthily.', 'M'],
      ['Appetite at its lowest for many women.', 'M'],
      ['Hunger increases; the body burns a little more energy now.', 'M'],
      ['Strong cravings: sweet, salty, carbs. Hungry = angrier. Keep snacks nearby.', 'S'],
    ]},
    { id: 'emotions', group: 'HER MOOD', icon: '💧', name: 'Emotions', t: [
      ['Relief that the run-up is over, but tired and low. Mood usually lifts after day 2–3.', 'M'],
      ['Most stable and positive mood. Shrugs things off easily.', 'M'],
      ['Upbeat, confident, outgoing.', 'M'],
      ['Calmer, more inward. Small things start to land harder.', 'M'],
      ['Most sensitive. Cries more easily, mood swings, feels things more intensely.', 'S'],
    ]},
    { id: 'patience', group: 'HER MOOD', icon: '🧨', name: 'Patience', t: [
      ['Patience low on heavy or painful days.', 'M'],
      ['Patience high.', 'M'],
      ['Patience high.', 'M'],
      ['Slowly shrinking.', 'M'],
      ['Shortest fuse. Habits she ignores all month (dishes, loud chewing, lateness) suddenly matter.', 'S'],
    ]},
    { id: 'self', group: 'HER MOOD', icon: '🪞', name: 'Self-worth', t: [
      ['May feel unattractive and puffy. Compliments help.', 'M'],
      ['Confidence returning.', 'M'],
      ['Feels most attractive; dresses up more, more likely to post photos.', 'M'],
      ['Confidence steady to slipping.', 'W'],
      ['More self-critical: worries about weight, looks, work, the relationship. Reassurance goes a long way.', 'M'],
    ]},
    { id: 'impulse', group: 'SAYING YES', icon: '🎲', name: 'Impulse: things she normally wouldn\'t', t: [
      ['Comfort-driven: treats, takeaway, "I deserve this" buys.', 'W'],
      ['More up for trying new things and saying yes to plans, but still thinks it through.', 'W'],
      ['Most adventurous: more likely to say yes to spontaneous ideas, take risks, try something new or bold.', 'W'],
      ['Back to cautious and routine.', 'W'],
      ['Impulses are emotional: retail therapy, "treat myself", snap decisions to feel better. Most likely to impulse buy. Not the time to pitch something big you need a sober yes to.', 'M'],
    ]},
    { id: 'openness', group: 'SAYING YES', icon: '🗺️', name: 'Openness to plans', t: [
      ['Low appetite for plans. Suggest easy, cosy things.', 'M'],
      ['Best time to suggest trips, new activities, big plans, changes. More curious, more open.', 'M'],
      ['Very open, social and adventurous. Great for dates and outings.', 'M'],
      ['Prefers routine and staying in.', 'W'],
      ['Least open. New ideas can feel like pressure. Wait a week if it isn\'t urgent.', 'M'],
    ]},
    { id: 'thinking', group: 'SAYING YES', icon: '🧠', name: 'Thinking & decisions', note: 'Research finds no real change in reasoning, memory or intelligence across the cycle. What changes is mood, and mood colours how things feel.', t: [
      ['Thinking is clear, but tiredness and pain can make focus harder.', 'M'],
      ['Focused and motivated. Good time to plan and decide things together.', 'W'],
      ['Confident; may take a bit more risk.', 'W'],
      ['Steady, detail-focused.', 'W'],
      ['Logic is the same, but emotions are louder. Arguing with "facts" won\'t help; listening will. Some women report brain fog.', 'M'],
    ]},
    { id: 'reactions', group: 'HER MOOD', icon: '🌋', name: 'Reactions', t: [
      ['Quick to snap if she\'s in pain.', 'M'],
      ['Reactions in proportion.', 'M'],
      ['Reactions in proportion, maybe more playful.', 'W'],
      ['Starting to take things more personally.', 'W'],
      ['Strongest reactions. Her feelings are real even if the trigger looks small. Never say "is it your period?".', 'S'],
    ]},
    { id: 'closeness', group: 'YOU TWO', icon: '🫂', name: 'Closeness', t: [
      ['Wants comfort: blankets, hot water bottle, being looked after.', 'M'],
      ['Sociable; wants to see friends and go out.', 'M'],
      ['Most affectionate and flirty. Wants attention.', 'M'],
      ['Home-body mode. Quiet nights in.', 'M'],
      ['Can swing between "hold me" and "leave me alone" in the same hour. Ask which she needs.', 'M'],
    ]},
    { id: 'conflict', group: 'YOU TWO', icon: '🗣️', name: 'Conflict', t: [
      ['Avoid heavy talks on painful days.', 'M'],
      ['Best window to discuss problems calmly.', 'M'],
      ['Good for talking things through; more forgiving.', 'W'],
      ['OK, but keep it short.', 'W'],
      ['Worst window to start serious talks. If she raises something: listen, don\'t defend or fix. Save your complaints for later.', 'S'],
    ]},
    { id: 'spending', group: 'SAYING YES', icon: '🛍️', name: 'Spending', t: [
      ['Comfort buys: food, cosy things, treats.', 'W'],
      ['Normal spending.', 'W'],
      ['More spending on clothes, beauty and looks in some studies.', 'M'],
      ['Normal to rising.', 'W'],
      ['More impulse buying. Sales and online shopping hit harder.', 'M'],
    ]},
    { id: 'stress', group: 'HER MOOD', icon: '🌀', name: 'Stress', t: [
      ['Moderate; physical discomfort adds to it.', 'M'],
      ['Handles stress best.', 'M'],
      ['Handles stress well.', 'W'],
      ['Stress tolerance falling.', 'W'],
      ['Worries more, overthinks, feels overwhelmed sooner.', 'S'],
    ]},
    { id: 'sleep', group: 'BODY', icon: '🛌', name: 'Sleep', t: [
      ['Pain can disturb sleep; may need more of it.', 'M'],
      ['Sleeps well.', 'M'],
      ['Sleeps well.', 'W'],
      ['Feels warmer at night; sleep can get lighter.', 'M'],
      ['Worst sleep for many women: restless, wakes up, tired in the day.', 'M'],
    ]},
    { id: 'exercise', group: 'BODY', icon: '🏃', name: 'Exercise', t: [
      ['Gentle walks, stretching. Don\'t push the gym.', 'M'],
      ['Great time for hard workouts and trying new sports.', 'M'],
      ['Strongest; good for active dates.', 'W'],
      ['Moderate exercise.', 'W'],
      ['Lighter activity. Exercise can help mood, but don\'t nag.', 'M'],
    ]},
    { id: 'skin', group: 'BODY', icon: '🧴', name: 'Skin', t: [
      ['Skin can be dull or spotty.', 'M'],
      ['Skin clearing.', 'M'],
      ['"Glow": skin often at its best.', 'M'],
      ['Oilier skin starting.', 'M'],
      ['Breakouts common, especially chin and jaw. Don\'t comment.', 'S'],
    ]},
    { id: 'jealousy', group: 'YOU TWO', icon: '👀', name: 'Jealousy', t: [
      ['Low to moderate.', 'W'],
      ['Secure.', 'W'],
      ['Notices other people more, and can be more jealous of rivals.', 'W'],
      ['Secure to slightly clingy.', 'W'],
      ['More likely to read too much into a late reply or a "like". Text back.', 'M'],
    ]},
  ];

  const PLAYBOOK = {
    period:   { do: ['Heat pad and painkillers on hand', 'Her favourite food', 'Take over chores'],
                dont: ['Plan big outings', 'Push for sex', 'Comment on her mood'] },
    fresh:    { do: ['Suggest trips and new plans', 'Sort out problems calmly', 'Try something new together'],
                dont: ['Waste it on routine'] },
    peak:     { do: ['Date night', 'Compliments and flirting', 'Go out and be social'],
                dont: ['Ignore her when she\'s dressed up'] },
    settling: { do: ['Cosy nights in', 'Films, cook together'],
                dont: ['Overbook the calendar'] },
    watchout: { do: ['Snacks, always', 'Listen and reassure', 'Do the dishes before she asks'],
                dont: ['Start arguments', 'Criticise', 'Say "you\'re just hormonal"', 'Leave her on read'] },
  };

  const MOODS = [
    { id: 'happy',        emoji: '😄', label: 'Happy' },
    { id: 'affectionate', emoji: '🥰', label: 'Affectionate' },
    { id: 'fine',         emoji: '🙂', label: 'Fine' },
    { id: 'tired',        emoji: '😴', label: 'Tired' },
    { id: 'sensitive',    emoji: '🥺', label: 'Sensitive' },
    { id: 'sad',          emoji: '😢', label: 'Sad' },
    { id: 'anxious',      emoji: '😟', label: 'Anxious' },
    { id: 'irritable',    emoji: '😤', label: 'Irritable' },
    { id: 'angry',        emoji: '😡', label: 'Angry' },
  ];

  const SYMPTOMS = [
    { id: 'cramps', emoji: '🤕',   label: 'Cramps' },
    { id: 'headache', emoji: '🤯', label: 'Headache' },
    { id: 'bloating', emoji: '🎈', label: 'Bloating' },
    { id: 'cravings', emoji: '🍫', label: 'Cravings' },
    { id: 'breasts', emoji: '💗',  label: 'Tender breasts' },
    { id: 'skin', emoji: '🫧', label: 'Breakouts' },
    { id: 'back', emoji: '🦴', label: 'Back pain' },
    { id: 'energy', emoji: '🔋', label: 'Low energy' },
  ];

  // Food cravings. Typical by phase: the strongest research signal is sweet / high-fat /
  // carb cravings in the week or so before a period; comfort food during it.
  const CRAVINGS = [
    { id: 'chocolate', emoji: '🍫', label: 'Chocolate' },
    { id: 'sweet',     emoji: '🍬', label: 'Sweets' },
    { id: 'salty',     emoji: '🍟', label: 'Salty' },
    { id: 'carbs',     emoji: '🍕', label: 'Carbs' },
    { id: 'cheesy',    emoji: '🧀', label: 'Cheesy' },
    { id: 'spicy',     emoji: '🌶️', label: 'Spicy' },
    { id: 'icecream',  emoji: '🍦', label: 'Ice cream' },
    { id: 'warm',      emoji: '🍜', label: 'Warm food' },
    { id: 'fizzy',     emoji: '🥤', label: 'Fizzy drinks' },
    { id: 'fruit',     emoji: '🍓', label: 'Fruit' },
  ];
  const CRAVING_TYPICAL = {
    period:   { ids: ['chocolate', 'warm', 'carbs'],  tip: 'Comfort food. A warm meal and a bar of chocolate never lose.' },
    fresh:    { ids: ['fruit', 'spicy', 'fizzy'],     tip: 'Appetite is calm. Lighter, fresher food goes down well.' },
    peak:     { ids: ['fruit', 'spicy', 'icecream'],  tip: 'Appetite at its lowest. She may skip the snacks entirely.' },
    settling: { ids: ['carbs', 'cheesy', 'sweet'],    tip: 'Hunger is creeping up. Keep the cupboard stocked.' },
    watchout: { ids: ['chocolate', 'salty', 'sweet'], tip: 'Peak craving season. Chocolate and crisps are diplomacy.' },
  };

  const FLOWS = [
    { id: 'spotting', label: 'Spotting' },
    { id: 'unknown',  label: 'Not sure' },
    { id: 'light',    label: 'Light' },
    { id: 'medium',   label: 'Medium' },
    { id: 'heavy',    label: 'Heavy' },
  ];

  const GROUPS = ['HER MOOD', 'YOU TWO', 'SAYING YES', 'BODY'];

  const OUTLOOK = {
    period: 'Low battery. Comfort mode: warm food, heat pad, zero drama.',
    fresh: 'The good stretch. Upbeat and easygoing. Pitch that trip.',
    peak: 'Top energy and confidence. Date night, compliments, go out.',
    settling: 'Slowing down. Cosy nights in beat big plans.',
    watchout: 'Short fuse, big feelings. Snacks, patience, listen.',
  };

  const EVIDENCE = { S: 'Strong evidence', M: 'Some evidence', W: 'Thin evidence' };

  const Content = { CRAVINGS, CRAVING_TYPICAL, GROUPS, OUTLOOK, PHASE_INFO, CATEGORIES, PLAYBOOK, MOODS, SYMPTOMS, FLOWS, EVIDENCE };
  if (typeof module !== 'undefined' && module.exports) module.exports = Content;
  else root.Content = Content;
})(typeof window !== 'undefined' ? window : globalThis);
