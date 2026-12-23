import { html } from '../ui/html.js';
import { keepLanguage, language, LANGUAGES } from '../ui/language.js';
import { copy } from './edition.js';

export const languageButtons = () => html`<div class="seg" role="radiogroup" aria-label="${copy.settings.language}">
  ${Object.entries(LANGUAGES).map(([id, name]) => html`<button type="button" role="radio" lang="${id}" aria-checked="${id === language}" data-act="choose-language" data-language="${id}">${name}</button>`)}</div>`;

export const languageActions = {
  'choose-language': ({ dataset: { language: chosen } }) => {
    if (chosen === language) return;
    keepLanguage(chosen);
    location.reload();
  },
};
