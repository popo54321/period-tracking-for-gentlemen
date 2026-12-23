import { inThisLanguage } from '../ui/language.js';
import { copy as english } from './en/copy.js';
import { copy as thai } from './th/copy.js';

export const copy = inThisLanguage({ en: english, th: thai });
