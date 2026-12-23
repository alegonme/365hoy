import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createPreferences, preferenceKey } from '../dist/preferences.js';
import { LANGUAGES } from '../dist/reader.js';
import { PRIVACY } from '../dist/interface.js';

const settings = { language: 'cop', liturgy: 'coptic', civil: 'julian', free: true };

function fixture() {
  const items = new Map([['unrelated', 'keep'], ['hoy-liturgy', 'roman']]);
  const store = createPreferences(() => ({
    getItem: key => items.get(key),
    setItem: (key, value) => items.set(key, value),
    removeItem: key => items.delete(key)
  }));
  return { items, store };
}

test('retention is opt-in and clearing only affects reader settings', () => {
  const { items, store } = fixture();
  assert.equal(store.read(), null);
  assert(store.removeLegacy());
  assert.deepEqual([...items.keys()], ['unrelated']);
  assert(store.save({ ...settings, reading: 'excluded' }));
  assert.deepEqual(store.read(), { remember: true, ...settings });
  assert(store.clear());
  assert.deepEqual([...items.entries()], [['unrelated', 'keep']]);
});

test('denied storage, incomplete consent and damaged records are handled', () => {
  const denied = createPreferences(() => { throw new Error('Blocked'); });
  assert.equal(denied.read(), null);
  assert.equal(denied.save(settings), false);
  assert.equal(denied.clear(), false);
  const { items, store } = fixture();
  for (const invalid of ['{', 'null', '[]', JSON.stringify(settings), '{"remember":true}', 'x'.repeat(513)]) {
    items.set(preferenceKey, invalid);
    assert.equal(store.read(), null);
  }
});

test('all languages have privacy controls and feedback', () => {
  for (const language of LANGUAGES) {
    for (const key of ['remember', 'detail', 'forget', 'cleared', 'error']) {
      assert(PRIVACY[language][key].trim());
    }
  }
});

test('embedded documents never start the reader or reveal the body', async () => {
  const source = readFileSync('dist/bootstrap.js', 'utf8');
  const document = { body: { hidden: true } };
  const window = { self: {}, top: {} };
  await runInNewContext('(async () => { ' + source + ' })()', { document, window });
  assert.equal(document.body.hidden, true);
});

test('the README uses the English privacy statement and About places it after the project', async () => {
  const { PRIVACY_NOTICE } = await import('../dist/interface.js');
  const readme = readFileSync('README.md', 'utf8');
  assert(readme.includes(PRIVACY_NOTICE.en.paragraphs.join('\n\n')));
  const html = readFileSync('dist/index.html', 'utf8');
  assert.match(html, /id="projectDisclosure"[\s\S]*?id="privacyDisclosure"[\s\S]*?id="translationDisclosure"/);
});
