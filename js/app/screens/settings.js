import { html } from '../../ui/html.js';
import { confirmAction } from '../../ui/dialog.js';
import { showToast } from '../../ui/toast.js';
import { copy, edition, featureParts } from '../edition.js';
import { state, store, replaceData } from '../state.js';
import { render } from '../shell.js';
import { applyTheme, THEMES } from '../theme.js';
import { keepLanguage } from '../../ui/language.js';
import { languageButtons } from '../language-picker.js';
import { pregnancySettings } from '../pregnancy-mode.js';
import { exportBackup, watchBackupPicker } from '../backup.js';
import { checkForUpdate } from '../update.js';
import { linkRow, settingsGroup, valueRow } from '../settings-rows.js';

function featureGroups() {
  const groups = new Map();
  for (const { title, rows, note } of featureParts('settingsSections')) {
    const group = groups.get(title) ?? { title, rows: [], notes: [] };
    group.rows.push(...rows);
    if (note) group.notes.push(note);
    groups.set(title, group);
  }
  return [...groups.values()].map((group) => ({ title: group.title, rows: group.rows, note: group.notes.length ? group.notes.join(' ') : null }));
}

const featureHandles = (act) => edition.features.some((feature) => Object.hasOwn(feature.actions ?? {}, act));

const languagePicker = () => html`<p class="eyebrow section-title">${copy.settings.language}</p>
    ${languageButtons()}`;

function themePicker() {
  const chosen = state.data.settings.theme;
  return html`<p class="eyebrow section-title">${copy.settings.appearance}</p>
    <div class="seg" role="radiogroup" aria-label="${copy.settings.theme}">
      ${THEMES.map((theme) => html`<button type="button" role="radio" aria-checked="${chosen === theme}" data-act="choose-theme" data-theme-choice="${theme}">${copy.settings.themes[theme]}</button>`)}
    </div>`;
}

export function eraseEverything() {
  store.wipe();
  keepLanguage();
  replaceData(store.load());
  applyTheme();
  state.view.onboardingStep = 0;
  state.view.onboardingFoundALog = null;
  state.view.tab = 'today';
  render();
  showToast(copy.settings.erased);
}

export const settingsScreen = {
  render() {
    const groups = featureGroups();
    return html`<header class="screen-head"><h1 class="title1">${copy.settings.title}</h1></header>
      ${groups.map((group, index) => settingsGroup({ ...group, isFirst: index === 0 }))}
      ${pregnancySettings()}
      ${languagePicker()}
      ${themePicker()}
      ${settingsGroup({
        title: copy.settings.yourData,
        rows: [
          linkRow({ act: 'export-backup', emoji: '⬇️', label: copy.settings.exportBackup }),
          linkRow({ act: 'import-backup', emoji: '⬆️', label: copy.settings.importBackup }),
        ],
        note: copy.settings.dataNote,
      })}
      <input type="file" id="import-file" accept="application/json,.json" hidden>
      ${settingsGroup({
        title: copy.settings.about,
        rows: [
          linkRow({ act: 'explain-predictions', label: copy.settings.howPredictionsWork }),
          linkRow({ act: 'explain-research-labels', label: copy.settings.researchLabels }),
          linkRow({ act: 'show-install-steps', label: copy.settings.addToHomeScreen }),
          linkRow({ act: 'check-for-update', label: copy.settings.checkForUpdates }),
          valueRow({ label: copy.settings.version, value: edition.version, act: featureHandles('tap-version') ? 'tap-version' : null }),
        ],
        note: copy.settings.aboutNote,
        hint: featureParts('versionHint')[0],
      })}
      <div class="group danger-group"><button class="row" type="button" data-act="erase-everything">${copy.settings.erase}</button></div>`;
  },
  afterRender(screen) {
    watchBackupPicker(screen.querySelector('#import-file'));
  },
};

export const settingsActions = {
  'check-for-update': checkForUpdate,
  'choose-theme': ({ dataset: { themeChoice } }) => {
    state.data.settings.theme = themeChoice;
    store.save(state.data);
    applyTheme();
    render({ keepScroll: true });
  },
  'erase-everything': () => confirmAction({
    title: copy.settings.eraseTitle,
    message: copy.settings.eraseMessage,
    confirmLabel: copy.settings.eraseConfirm,
    hold: true,
    alternative: { label: copy.settings.exportFirst, onSelect: exportBackup },
    onConfirm: eraseEverything,
  }),
};
