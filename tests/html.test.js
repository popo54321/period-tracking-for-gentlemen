import { test } from 'node:test';
import assert from 'node:assert/strict';
import { html, joinHtml, trustedHtml } from '../js/ui/html.js';

const render = (markup) => String(markup);

test('values are escaped', () => {
  assert.equal(render(html`<p>${'<b>"Tom" & \'Jerry\'</b>'}</p>`), '<p>&lt;b&gt;&quot;Tom&quot; &amp; &#39;Jerry&#39;&lt;/b&gt;</p>');
});

test('nested templates and trusted markup are not escaped twice', () => {
  assert.equal(render(html`<p>${html`<b>${'&'}</b>`}${trustedHtml('<i>ok</i>')}</p>`), '<p><b>&amp;</b><i>ok</i></p>');
});

test('lists are joined', () => {
  assert.equal(render(html`<ul>${['a', 'b'].map((item) => html`<li>${item}</li>`)}</ul>`), '<ul><li>a</li><li>b</li></ul>');
  assert.equal(render(joinHtml(['a', '<b>'], html`<br>`)), 'a<br>&lt;b&gt;');
});

test('missing values and booleans leave nothing in content', () => {
  assert.equal(render(html`<p>${null}${undefined}${false}${true}</p>`), '<p></p>');
});

test('zero is printed', () => {
  assert.equal(render(html`<p>${0}</p>`), '<p>0</p>');
});

test('booleans inside an attribute value are written out', () => {
  assert.equal(render(html`<button aria-pressed="${true}" aria-checked="${false}"></button>`), '<button aria-pressed="true" aria-checked="false"></button>');
});

test('attribute values are escaped', () => {
  assert.equal(render(html`<a title="${'"quoted"'}"></a>`), '<a title="&quot;quoted&quot;"></a>');
});
