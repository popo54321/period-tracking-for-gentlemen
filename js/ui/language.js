// Chosen once, when the app opens. Changing the language opens the app again.
const KEY = 'watchout.language';
export const LANGUAGES = { en: 'English', th: 'ไทย' };

function savedLanguage() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export const language = Object.hasOwn(LANGUAGES, savedLanguage()) ? savedLanguage() : 'en';
export const inThisLanguage = (versions) => versions[language];

export function keepLanguage(chosen = language) {
  localStorage.setItem(KEY, chosen);
}
