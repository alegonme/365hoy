import test from 'node:test';
import assert from 'node:assert/strict';
import * as copy from '../dist/interface.js';
import { LANGUAGES } from '../dist/reader.js';

test('Syriac labels and explanations contain no untranslated English prose', () => {
  const allowed = /365hoy Project|365hoy|Digital Bible Society|Horner|CC BY 4\.0|BCP 1979|CSB 1917|\.txt|\{n\}/g;
  const groups = ['UI', 'MORE', 'SETTINGS', 'ABOUT_COPY', 'LICENSE_COPY', 'INTEGRATION',
    'HOME_COPY', 'CREDIT_COPY', 'PRIVACY', 'PRIVACY_NOTICE', 'HORNER_ABOUT', 'REFERENCE_BOOKS'];
  for (const group of groups) {
    for (const [key, values] of Object.entries(copy[group].syc)) {
      if (group === 'UI' && ['locale', 'version'].includes(key)) continue;
      for (const value of [values].flat()) {
        const text = value.replace(allowed, '');
        assert.doesNotMatch(text, /[A-Za-z]/, group + '.' + key);
        assert.match(text, /\p{Script=Syriac}/u, group + '.' + key);
      }
    }
  }
});

test('each translation uses the English attribution name exactly once per credit', () => {
  for (const lang of LANGUAGES) {
    for (const text of [copy.LICENSE_COPY[lang].cc, copy.ABOUT_COPY[lang].reuse]) {
      assert.equal(text.split('365hoy Project').length, 2, lang);
    }
  }
});
