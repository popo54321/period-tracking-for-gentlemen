import { inThisLanguage } from '../ui/language.js';
import * as english from './en/content.js';
import * as thai from './th/content.js';

export const {
  phases, outlook, topicGroups, topics, researchLabels, advice, verdicts, dateIdeas, handbook, inAMood, moods, symptoms, cravings, typicalCravings, training,
} = inThisLanguage({ en: english, th: thai });
