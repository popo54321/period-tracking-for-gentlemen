const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

class Markup {
  constructor(text) { this.text = text; }
  toString() { return this.text; }
}

export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (character) => ENTITIES[character]);

export const trustedHtml = (text) => new Markup(text);

const isAttributeValue = (textBefore) => textBefore.endsWith('="');

function toMarkup(value) {
  if (value instanceof Markup) return value.text;
  if (Array.isArray(value)) return value.map(toMarkup).join('');
  if (value === null || value === undefined || value === false || value === true) return '';
  return escapeHtml(value);
}

function toAttributeValue(value) {
  return typeof value === 'boolean' ? String(value) : toMarkup(value);
}

export function html(strings, ...values) {
  return new Markup(values.reduce((text, value, index) => {
    const markup = isAttributeValue(strings[index]) ? toAttributeValue(value) : toMarkup(value);
    return text + markup + strings[index + 1];
  }, strings[0]));
}

export const joinHtml = (parts, separator) => html`${parts.flatMap((part, index) => (index ? [separator, part] : [part]))}`;
