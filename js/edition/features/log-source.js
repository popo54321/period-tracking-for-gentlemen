import { html } from '../../ui/html.js';
import { recall, remember } from '../../app/device-memory.js';
import { radio } from '../../app/log-sections.js';
import { hiddenEmoji } from '../../app/phase-view.js';
import { copy } from '../copy.js';

const GUESS = 'guess';
const SHE_SAID = 'her';

export const sourceSection = {
  fields: [{ key: 'source', clean: (value) => (value === SHE_SAID ? SHE_SAID : GUESS), annotatesOnly: true }],
  blank: () => ({ source: recall('lastSource') ?? GUESS }),
  render: (draft) => html`<div class="section"><p class="eyebrow">${copy.log.source.title}</p>
    <div class="seg" role="radiogroup" aria-label="${copy.log.source.group}">
      ${radio('source', GUESS, draft.source !== SHE_SAID, html`${hiddenEmoji('🤔')} ${copy.log.source.guess}`)}
      ${radio('source', SHE_SAID, draft.source === SHE_SAID, html`${hiddenEmoji('💬')} ${copy.log.source.sheSaid}`)}
    </div>
    <p class="helper">${copy.log.source.helper}</p>
  </div>`,
  choose: {
    source(draft, value) {
      draft.source = value;
    },
  },
  afterSave: (draft) => remember('lastSource', draft.source),
};
