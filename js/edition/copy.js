import { html } from '../ui/html.js';
import { count, dayAndMonth } from '../ui/format.js';

const inDays = (days) => (days <= 1 ? 'tomorrow' : `in ${days} days`);
const variesBy = (days) => `cycle length varies by about ${count(days, 'day')}`;

export const copy = {
  appName: 'WATCHOUT!',

  common: {
    day: 'Day',
    inDays,
    disclaimer: 'Not medical advice, not a contraception guide.',
    shortDisclaimer: 'Not medical advice.',
  },

  tabs: { today: 'Today', guide: 'Guide', calendar: 'Calendar', insights: 'Insights', settings: 'Settings' },

  today: {
    noData: 'No data yet',
    emptyTitle: "Tell me when her last period started and I'll work out the rest.",
    emptyHint: 'Older dates help too, if you remember them.',
    addFirstPeriod: 'Add her last period',
    ofAbout: (length, isGuess) => `of ~${length}${isGuess ? ' (guess)' : ''}`,
    daysLate: (days) => `~${days} late`,
    periodDay: (day) => `Period · day ${day}`,
    periodDue: 'Period due',
    ringLabel: (day, length, phase, expected) =>
      `Day ${day} of about ${length}. Phase: ${phase}. ${expected ? `Period expected around ${expected}.` : ''} Opens the phase guide.`,
    moodOutlook: 'Mood forecast',
    usualMood: (emoji, mood, share) => html`She's usually ${emoji} ${mood} around now (${share}% of your logs).`,
    comingUp: 'Coming up',
    phaseSoon: (phase, days, name) => html`${phase} ${days === 1 ? 'from tomorrow' : `in ${days} days`}${name === 'follicular' ? '. Hang in there.' : ''}`,
    periodExpected: (date, days) => `Period ~${date} · ${inDays(days)}`,
    periodMargin: (margin, confidence) => `±${margin} · ${confidence} confidence`,
    dueQuestion: "Her period's due. Has it started?",
    lateQuestion: (days) => `About ${days} late. Has it started?`,
    yesToday: 'Yes, today',
    notYet: 'Not yet',
    startedEarlier: 'It started earlier…',
    veryLate: "That's later than her usual range. Stress, illness and travel can all push a period back. If it carries on, she may want to do a pregnancy test or see a doctor.",
    cyclesDrift: 'Cycles drift. Stress, travel and being ill can all shift them.',
    stillGoing: (day) => `Period day ${day}. Still going?`,
    endedToday: 'It ended today',
    stillOn: 'Still on',
    startedToast: "Logged. Hot water bottle o'clock.",
    endedToast: 'Last day logged. If it comes back, just log it.',
    askHowToday: "How's she doing today?",
    logged: '✓ Logged today · Edit',
    loggedMood: (mood) => `${mood} today · Edit`,
    loggedMoods: (moods) => `${moods} today · Edit`,
  },

  chance: {
    today: 'Pregnancy chance today',
    levels: { veryLow: 'Very low', low: 'Low', medium: 'Medium', high: 'High', unknown: 'Unknown' },
    lateNote: "Her period's late, so this estimate no longer works.",
    disclaimer: "A rough estimate. Don't use it as contraception.",
  },

  confidence: {
    title: (level) => `${level} confidence`,
    levels: { none: 'No data', low: 'Low', medium: 'Medium', high: 'High' },
    reasons: {
      noPeriods: () => 'Add the day her last period started to get going.',
      onePeriod: () => "Only one period so far, so I'm assuming a typical 28-day cycle for now.",
      fewCycles: ({ countedCycles }) => `Only ${count(countedCycles, 'full cycle')} so far. Predictions get sharper from 3.`,
      irregular: ({ countedCycles, variation }) => `${countedCycles} cycles logged, but her ${variesBy(variation)}, so treat the dates as rough.`,
      steady: ({ countedCycles, variation }) => `${countedCycles} cycles logged and her ${variesBy(variation)}.`,
      settling: ({ countedCycles, variation }) => `${countedCycles} cycles logged. Her ${variesBy(variation)}.`,
    },
  },

  warnings: {
    missedEntry: {
      title: () => 'A period may be missing',
      body: ({ length, gapStart }) => `The ${length}-day gap from ${dayAndMonth(gapStart)} looks like two cycles. It's left out of the averages until you say what happened.`,
    },
    longGap: {
      title: () => 'Long gap',
      body: ({ length, gapStart }) => `${length} days between periods from ${dayAndMonth(gapStart)}. Either one didn't get logged or her cycle really was that long. Left out of the averages for now.`,
    },
    shortGap: {
      title: () => 'Very short gap',
      body: ({ length, from, to }) => `Only ${length} days between the periods on ${dayAndMonth(from)} and ${dayAndMonth(to)}. One of them may be spotting or a mis-tap. Left out of the averages.`,
    },
    irregular: {
      title: () => 'Irregular cycles',
      body: ({ variation }) => `Her cycle length varies by about ${variation} days, so predictions are rough. If it keeps jumping around, it's worth her bringing up with a doctor.`,
    },
    unusualLastCycle: {
      title: () => 'Last cycle was unusual',
      body: ({ length, usual }) => `Her last cycle was ${length} days. She's usually around ${usual}. One odd cycle is common: stress, travel and illness can all do it.`,
    },
    outsideTypicalRange: {
      title: () => 'Outside the typical range',
      body: ({ average }) => `Her average cycle is ${average} days. The typical range is 21 to 35. If it stays like this, it's worth her bringing up with a doctor.`,
    },
    late: {
      title: ({ days }) => `Period ${days} days late`,
      body: ({ veryLate }) => (veryLate
        ? "That's later than her usual range. Stress, illness and travel can all push a period back. If it carries on, she may want to do a pregnancy test or see a doctor."
        : 'A bit later than expected. A few days late is common. Log it when it starts.'),
    },
    longPeriod: {
      title: () => 'Long period',
      body: ({ start, days }) => `Her period from ${dayAndMonth(start)} lasted ${days} days. If periods over 8 days keep happening, it's worth her seeing a doctor.`,
    },
  },

  pregnancy: {
    mode: 'Pregnancy mode',
    week: 'Week',
    ringDays: 'in pregnancy mode',
    ringWeeks: (extraDays) => (extraDays ? `and ${extraDays} (approx.)` : 'approx.'),
    ringLabel: (caption, number) => `Pregnancy mode. ${caption} ${number}.`,
    onSince: (date, days) => `On since ${date} · ${days} so far.`,
    weekExplained: (week, lastPeriod) => `About week ${week}, counted from the start of her last period (${lastPeriod}). That's how doctors count it. Treat it as a rough guide.`,
    pausedOnToday: 'Period predictions, late warnings and the pregnancy chance are on hold. You can still log her mood. Turn it off in Settings.',
    waitingLabel: 'Waiting for her first period after pregnancy mode',
    waitingShort: 'Waiting for her period',
    periodBackQuestion: 'Has her period come back?',
    endedOn: (date, days) => `Pregnancy mode ended on ${date} after ${days}. Predictions start again from her first period after that.`,
    startedEarlier: 'Started earlier',
    waiting: 'Waiting',
    insightsActive: (date, week) => `On since ${date}${week === null ? '' : ` · about week ${week}`}`,
    insightsEnded: (date, days) => `Ended ${date} after ${days}. Log her first period to get predictions going again.`,
    historyKept: (date) => `Predictions are on hold. Her earlier cycles are kept, and nothing before ${date} changes.`,
    switchLabel: "She's pregnant",
    now: 'now',
    delete: 'Delete',
    settingsNote: "Puts period predictions and late warnings on hold from the day you switch it on. Switch it off when it's over and predictions restart from her first period after that. Only the dates in between are affected. Only flicked it on to see what happens? Delete the record.",
    turnOnTitle: 'Turn on pregnancy mode?',
    turnOnMessage: 'From today, period predictions, late warnings and the pregnancy chance go on hold. Everything before today stays as it is. You can turn it off any time.',
    turnOnConfirm: "She's pregnant",
    turnedOn: 'Congratulations! Pregnancy mode is on.',
    turnOffTitle: 'Turn off pregnancy mode?',
    turnOffMessage: (days) => `It's been on for ${days} and stays on record. Predictions start again once you log her first period after today.`,
    turnOffConfirm: 'Turn off',
    turnedOff: 'Pregnancy mode off. Log her period when it comes back.',
    deleteMistake: 'Switched it on by mistake? Delete it',
    deletedMistake: 'Deleted. Never happened.',
    deleteTitle: 'Delete this record?',
    deleteMessage: (from, to) => `${from} – ${to}. Those dates go back to normal tracking, as if pregnancy mode was never on.`,
    deleted: 'Record deleted.',
  },

  guide: {
    title: 'Phase guide',
    phases: 'Phases',
    now: ' (now)',
    dayRange: (first, last) => (first === last ? `Day ${first}` : `Days ${first}–${last}`),
    nowLate: (range) => `${range} · now (period is late)`,
    nowOnDay: (range, day, days) => `${range} · now, day ${day} of ${days}`,
    startsIn: (range, days) => `${range} · ${days === 1 ? 'starts tomorrow' : `starts in ${days} days`}`,
    pattern: 'Her pattern',
    commonSymptoms: (symptoms) => `Common: ${symptoms}`,
    advice: { title: "Gentleman's playbook", do: '✅ DO', avoid: "🚫 DON'T" },
    whatLabelsMean: 'What do the research labels mean?',
    pausedForPregnancy: 'Pregnancy mode is on, so her phases are on hold. This guide is for when they come back.',
    backAfterPregnancy: 'The phases come back once you log her first period after the pregnancy.',
  },

  log: {
    today: (date) => `Today · ${date}`,
    previousDay: 'Previous day',
    nextDay: 'Next day',
    pregnancyMode: '🤰 Pregnancy mode',
    period: 'Period',
    flowGroup: 'Period flow',
    flowOptions: { none: 'No', period: 'Period', lastDay: 'Last day', spotting: 'Spotting' },
    flowStates: {
      '': 'Not on her period today.',
      unknown: "She's on her period. No need to ask how heavy.",
      end: 'Her period finished today.',
      spotting: "A few drops of blood, not a proper period. It's common around ovulation or just before a period, and it won't count as a period start.",
    },
    flowNotes: {
      cameBack: '↳ Came back after it "ended"? No problem. I\'ll count it as the same period.',
      lastDayWithoutStart: '↳ Last day marked. Add the first day too if you know it, so I learn how long her periods last.',
      lastDay: "↳ Marked as her last day. If it comes back in the next few days, log it and I'll count it as the same period.",
      start: (days) => `↳ Marked as a period start. I'll assume ~${days} unless you mark the last day.`,
    },
    mood: 'Her mood',
    severalMoods: 'Pick all that fit. Mixed days are normal.',
    symptoms: 'Symptoms',
    cravings: "What's she craving?",
    cravingsHelper: 'Pick any. This feeds her Snack radar.',
    source: {
      title: 'How do you know?',
      group: 'Source',
      guess: 'My guess',
      sheSaid: 'She told me',
      helper: 'What she tells you counts double when I learn her pattern.',
    },
    clear: 'Clear day',
    save: 'Save',
    savedDay: (date) => `Saved ${date}`,
    savedMessages: ['Saved. Noted, gentleman.', 'Logged. Good man.', 'Saved. Future you says thanks.'],
    cleared: 'Day cleared.',
    discardTitle: 'Discard changes?',
    discardMessage: "You've picked a few things for this day but haven't saved them.",
    discard: 'Discard',
  },

  calendar: {
    weekdays: [['M', 'Monday'], ['T', 'Tuesday'], ['W', 'Wednesday'], ['T', 'Thursday'], ['F', 'Friday'], ['S', 'Saturday'], ['S', 'Sunday']],
    states: {
      spotting: 'Spotting',
      lastDay: 'Period, last day',
      flow: (flow) => (flow === 'unknown' ? 'Period' : `Period, ${flow}`),
      assumed: 'Period (assumed)',
      predicted: 'Predicted period',
      pregnancy: 'Pregnancy mode',
    },
    moods: (labels) => `${labels.length === 1 ? 'Mood' : 'Moods'}: ${labels.join(', ')}`,
    phase: (name, isPredicted) => `Phase: ${name}${isPredicted ? ' (predicted)' : ''}`,
    ovulation: 'Estimated ovulation',
    pregnancyDay: (days) => `🤰 Pregnancy mode · day ${days}`,
    waitingAfterPregnancy: 'Waiting for her first period after pregnancy mode',
    today: (day, nextPeriod) => `Day ${day} today${nextPeriod ? ` · period ~${nextPeriod}` : ''}`,
    noPeriods: 'No periods logged yet',
    hint: html`Tap the first day of any past period. <b>Long-press</b> to add starts quickly.`,
    legend: 'Legend',
    legendPrefix: { premenstrual: '⚠️ ' },
    logged: 'logged',
    predicted: 'predicted',
    ovulationKey: 'ovulation',
    pregnancyKey: 'pregnancy',
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    backToToday: 'Back to today',
    futureDay: (predicted) => `Can't log the future. Yet. 🔮${predicted ? ` Predicted: ${predicted}` : ''}`,
    periodAdded: (date) => `Period start added · ${date}`,
    periodRemoved: (date) => `Period removed · ${date}`,
  },

  insights: {
    title: 'Insights',
    emptyTitle: 'No crystal ball yet',
    emptyHint: "Predictions need at least one period start. Two is better. Six is chef's kiss.",
    addPeriodStart: 'Add a period start',
    nextPeriod: 'Next period',
    likelyBetween: (when, earliest, latest) => `${when} · likely ${earliest}–${latest}`,
    howItWorks: 'How it works ›',
    then: 'Then',
    whatHappened: 'What happened?',
    forgotToLog: '📝 I forgot to log a period',
    reallyThatLong: '🌀 Her cycle really was that long',
    checkCalendar: 'Check calendar ›',
    moreWarnings: (hidden) => `+${hidden} more`,
    forgottenToast: 'Got it. 👍',
    realToast: 'Got it. Counted as a real, longer cycle.',
    fertility: {
      title: 'Pregnancy chance (rough)',
      today: 'Today',
      windowNow: 'Fertile window now (est.)',
      nextWindow: 'Next fertile window (est.)',
      note: 'Based on research into the chance of pregnancy from unprotected sex on each day around ovulation, widened because her ovulation date is only a guess. Never use it as contraception.',
    },
    numbers: {
      title: 'Her numbers',
      days: (days) => `${days} days`,
      averageCycle: 'Avg cycle',
      averageCycleNeedsData: 'Avg cycle (need 2 starts)',
      variation: 'Variation',
      averagePeriod: 'Avg period',
      cyclesLogged: 'Cycles logged',
    },
    timing: {
      title: 'Phase timing',
      standard: 'Using the standard timing for now. Log her mood for 2+ cycles and the phases start shifting to fit her.',
      personal: (share, premenstrualDays, ovulationDays) =>
        `Phases are ${share}% based on your logs. PMS starts about ${premenstrualDays} days before her period${ovulationDays ? `, and ovulation is about ${ovulationDays} days before it` : ''}.`,
      progress: 'Phase timing personalised',
    },
    pattern: {
      title: 'Her pattern',
      moodShare: (mood, share) => `${mood} · ${share}% of logs`,
      notEnough: 'Not enough logs yet',
      cravings: (cravings) => `Before her period she mostly craves ${cravings}.`,
      hardestStretch: (days) => `Her toughest stretch: the last ${days} days before her period.`,
      locked: 'Log her mood for 3 cycles to unlock her pattern.',
      progress: 'Cycles of mood logs',
      cyclesSoFar: (cycles, needed) => `${cycles} / ${needed} cycles`,
    },
    history: {
      title: 'Cycle history',
      ongoing: (start) => `${start} – now`,
      currentDay: (day) => `day ${day} · current`,
      ongoingPregnancy: (start) => `🤰 ${start} – now`,
      pregnancyDays: (days) => `${days} · pregnancy`,
      paused: 'paused',
      cycle: (length, periodLength, isOdd) => `${length} days${periodLength ? ` · ${periodLength}d` : ''}${isOdd ? ' ⚠️' : ''}`,
      pregnancyCycle: (length) => `${length} days · 🤰 pregnancy`,
      forgotten: (length) => `${length} days`,
      irregular: (length) => `${length} days · irregular`,
      showAll: (rows) => `Show all (${rows})`,
    },
  },

  settings: {
    title: 'Settings',
    appearance: 'Appearance',
    theme: 'Theme',
    themes: { system: 'System', light: 'Light', dark: 'Dark' },
    yourData: 'Your data',
    exportBackup: 'Export backup',
    importBackup: 'Import backup',
    dataNote: "It all lives on this phone. Export a backup now and then so a lost phone doesn't mean a lost history.",
    about: 'About',
    howPredictionsWork: 'How predictions work',
    researchLabels: 'What the research labels mean',
    addToHomeScreen: 'Add to Home Screen',
    version: 'Version',
    aboutNote: "Not medical advice, not a contraception guide. Every woman is different: she's the expert.",
    erase: 'Erase all data',
    eraseTitle: 'Erase everything?',
    eraseMessage: "Every cycle, mood and setting on this phone will be gone. You can't undo this.",
    eraseConfirm: 'Hold to erase everything',
    exportFirst: 'Export a backup first',
    erased: 'All clear. Fresh start.',
  },

  backup: {
    shareTitle: 'WATCHOUT! backup',
    shared: 'Backup ready. Keep it somewhere safe.',
    downloaded: 'Backup downloaded.',
    notABackup: "That's not a WATCHOUT! backup.",
    replaceTitle: 'Replace everything with this backup?',
    replaceMessage: (periods, lastEntry) => `${periods} logged, last entry ${lastEntry}. Whatever's on this phone now gets replaced.`,
    none: 'none',
    replace: 'Replace',
    restored: 'Backup restored.',
  },

  install: {
    hint: 'Add WATCHOUT! to your Home Screen and it opens like any other app.',
    how: 'How?',
    dismiss: 'Dismiss',
    title: 'Add to Home Screen',
    steps: html`<h3>iPhone (Safari)</h3><ol><li>Tap the Share button (square with an arrow).</li><li>Scroll and tap <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b>.</li></ol>
      <h3>Android (Chrome)</h3><ol><li>Tap the <b>⋮</b> menu.</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li></ol>
      <p>It then opens full screen with its own icon and works offline. The data stays in that browser on this phone.</p>`,
  },

  info: {
    predictionsTitle: 'How predictions work',
    predictions: html`<p>I take the gaps between her period starts, count recent cycles a bit more, and add a range based on how much they vary. With little data I lean on a typical 28-day cycle.</p>
      <p>Phases are worked back from the next period, with ovulation about 14 days before it. As you log her mood, the phases shift to match when she's at her best and when the tough days start. After about 6 cycles of mood logs, the timing is all hers.</p>
      <p>Gaps that look like a missed entry, or are far too short or long, are left out of the averages and flagged.</p>
      <p>The more starts you log, the tighter it gets. It's still a guess, so never use it as contraception.</p>`,
    researchLabelsTitle: 'Research labels',
    researchLabels: (label) => html`<p>Each line in the guide has a label for how much research backs it up.</p>
      <p>${label('well')} Lots of studies agree, and most women notice it.</p>
      <p>${label('some')} A few studies found it, or lots of women report it.</p>
      <p>${label('little')} Small or mixed studies. Plenty of women won't notice it at all.</p>
      <p>Every woman is different. After 3 cycles of mood logs, "Her pattern" on the Insights tab shows what you've actually seen.</p>`,
  },

  onboarding: {
    progress: (step, steps) => `Step ${step} of ${steps}`,
    tagline: 'A cycle tracker for brave gentlemen.',
    features: [
      ['🗓', 'Know what day of her cycle it is'],
      ['🔮', 'See her next period coming'],
      ['🧭', 'Get a heads-up on her mood, and a game plan'],
    ],
    private: '🔒 Private. Everything stays on this phone. No account, no cloud.',
    start: "Let's go",
    skip: 'Skip setup',
    whenTitle: 'When did her last period start?',
    whenHint: 'Tap the first day. Add older ones too: the more you add, the better the guesses.',
    periodStart: ', period start',
    startsAdded: (starts) => {
      if (starts === 0) return 'No starts yet';
      if (starts === 1) return '1 start added';
      return `${starts} starts added${starts >= 3 ? '. Nice one.' : ''}`;
    },
    next: 'Next',
    done: 'Done',
    later: "I'll add it later",
  },

  snackRadar: {
    title: 'Snack radar',
    fromHerLogs: "From what you've logged for her in this phase.",
  },

  training: {
    title: 'Training',
    today: 'Training today',
    parts: { focus: 'Focus', rewards: 'Rewards', tasks: 'Tasks', corrections: 'Corrections', inBed: 'In bed', care: 'Caring for her' },
    howItWorks: 'How training works ›',
    howTitle: 'How training works',
    how: html`<p>Behaviour that gets rewarded happens more. That's one of the best-tested ideas in psychology. Timing it to her cycle is a different matter: nobody has studied that, so treat the phase tips as a starting point and adjust to her.</p>
      <p>Reward straight away, and say what it's for. "Good girl for texting" works better than "good girl".</p>
      <p>Bring in one new rule at a time, and build it up in small steps until she keeps it without being asked.</p>
      <p>Be consistent. A rule you only enforce sometimes doesn't stick.</p>
      <p>Give her far more rewards than corrections.</p>
      <p>Keep corrections inside what you've both agreed.</p>
      <p>Her safeword and your check-ins hold in every phase.</p>
      <p>Her mood logs show what's working. If she's often irritable in one phase, ease off there.</p>`,
    unlocked: 'Training switch unlocked.',
    settingsTitle: 'Training',
    settingsSwitch: 'Training guide',
    settingsNote: 'Adds training tips for each phase to Guide and Today. Only on this phone.',
    turnedOn: 'Training guide on.',
    turnedOff: 'Training guide off.',
  },

  pin: {
    lockNow: 'Lock now',
    locked: 'Locked',
    enter: 'Enter your PIN',
    forgot: 'Forgot?',
    delete: 'Delete',
    usePasskey: 'Use fingerprint or face',
    passkeyFailed: "Didn't work. Use your PIN.",
    wrong: 'Nope. Try again.',
    tooManyTries: (wait) => `Too many tries. Take a breath and try again in ${wait}`,
    forgotTitle: 'Forgot your PIN?',
    forgotMessage: "There's no account and no server, so there's nothing to reset. The only way back in is to erase all data on this phone.",
    forgotConfirm: 'Hold to erase and start over',
    setupTitles: { set: 'Set a PIN', change: 'Change PIN', remove: 'Turn off PIN' },
    steps: { current: 'Enter your current PIN', choose: 'Choose a 6-digit PIN', repeat: 'Type it again' },
    mismatch: "Those didn't match. One more time.",
    removed: 'PIN removed.',
    set: 'PIN set. Fort Knox.',
    settingsTitle: 'Privacy',
    settingsSwitch: 'PIN lock',
    change: 'Change PIN',
    passkeySwitch: 'Fingerprint or face unlock',
    settingsNote: "Hides the app behind a 6-digit PIN. It's a curtain, not a vault.",
    passkeyNote: "Fingerprint or face uses your phone's own screen lock. The PIN always works too.",
    passkeyOff: 'Fingerprint and face unlock off.',
    passkeyOn: 'Done. Your finger or face is the key now.',
    passkeyUnavailable: "Couldn't set that up on this phone. Your PIN still works.",
    offerTitle: 'Lock it up?',
    offerText: 'Add a 6-digit PIN so nobody stumbles into her cycle data. You can change it later.',
    offerAccept: 'Set a PIN',
    offerDecline: 'Not now',
  },
};
