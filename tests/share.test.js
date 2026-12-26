import test from 'node:test';
import assert from 'node:assert/strict';
import { meditationText, shareMeditation, SHARE_FOOTER, SHARE_COPY } from '../dist/share.js';
import { getSteps } from '../dist/session.js';
import { UI } from '../dist/interface.js';
import { LANGUAGES, loadLanguage, resolve } from '../dist/reader.js';
import { readFileSync } from 'node:fs';
test('both experiences preserve all seven steps, full reading and compact credits in every language', async () => {
  for (const lang of LANGUAGES) {
    await loadLanguage(lang);
    const r = resolve('independent', '2027-01-01', lang);
    assert.match(SHARE_FOOTER[lang], /^365hoy Project — https:\/\/365hoy\.com\/\n[^\n]+: https:\/\/365hoy\.com\/rights\/NOTICES-AND-TERMS\.txt$/u);
    assert.equal(SHARE_FOOTER[lang].split('\n').length, 2);
    if (lang === 'es') assert.equal(SHARE_FOOTER[lang], '365hoy Project — https://365hoy.com/\nMás información: https://365hoy.com/rights/NOTICES-AND-TERMS.txt');
    assert.ok(readFileSync(`public/rights/edition-rights/${lang}.txt`, 'utf8').length > 100);
    assert.equal(SHARE_COPY[lang].length, 3);
    for (const night of [false,true]) {
      const steps = getSteps(r.editorial.record, night, UI[lang]);
      const text = meditationText({date:r.date,steps,reading:r.reading,reference:r.reference,notices:['notice'],lang});
      for (const s of steps) for (const value of [s.label.toUpperCase(),s.text,s.extra].filter(Boolean)) assert.ok(text.includes(value));
      assert.ok(text.includes(r.reading));
      assert.ok(text.startsWith(r.date + '\n\n' + steps[0].label.toUpperCase() + '\n'));
      assert.ok(text.includes(steps.find(s=>s.reading).label.toUpperCase()+' ('+r.reference+')\n'+r.reading));
      assert.ok(text.endsWith('\n\n-----\n\n'+SHARE_FOOTER[lang]));
      assert.ok(text.endsWith(SHARE_FOOTER[lang]));
      assert.ok(!text.includes('Source archive SHA-256'));
    }
  }
});
test('native share, cancellation, clipboard fallback and failure', async () => {
  let copied = 0;
  const clipboard = {writeText: async text => {assert.equal(text,'full');copied++;}};
  assert.equal(await shareMeditation({share: async payload => assert.deepEqual(payload,{text:'full'}),clipboard},'full'),'shared');
  assert.equal(await shareMeditation({share: async () => {throw {name:'AbortError'};},clipboard},'full'),'cancelled');
  assert.equal(copied,0);
  assert.equal(await shareMeditation({clipboard},'full'),'copied');
  assert.equal(await shareMeditation({},'full'),'failed');
});
