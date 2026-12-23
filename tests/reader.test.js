import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGES, TRACKS, resolve, loadLanguage } from '../dist/reader.js';
import { formatDisplayDate } from '../dist/dates.js';
import { getSteps } from '../dist/session.js';
import { UI, INTEGRATION, SCRIPTURE_SOURCES } from '../dist/interface.js';
import calendar from '../dist/calendar.js';
import contexts from '../dist/contexts.js';

await Promise.all(LANGUAGES.map(loadLanguage));
const dateAt = day => new Date(Date.UTC(2027, 0, day + 1)).toISOString().slice(0, 10);

test('the full calendar keeps every unavailable day and context', () => {
  const reached = new Set();
  let available = 0;
  let unavailable = 0;
  for (const track of TRACKS) {
    assert.equal(calendar[track].length, 27028);
    calendar[track].forEach((key, day) => {
      const reading = resolve(track, dateAt(day), 'cop');
      if (reading.state === 'available') {
        available++;
        assert.equal(reading.positions, contexts[key].positions);
        reached.add(key);
      } else {
        unavailable++;
        assert.match(key, /^[A-E]$/);
        assert.equal(reading.editorial, undefined);
      }
    });
  }
  assert.equal(available, 238522);
  assert.equal(unavailable, 4730);
  assert.equal(reached.size, Object.keys(contexts).length);
});

test('both sessions work in every language and context', async () => {
  assert.equal(LANGUAGES.length, 8);
  assert.equal(TRACKS.length, 9);
  for (const language of LANGUAGES) {
    const { default: edition } = await import('../dist/editions/' + language + '.js');
    assert.equal(Object.keys(edition.records).length, 1233);
    assert.equal(INTEGRATION[language].tracks.length, 9);
    for (const context of Object.values(contexts)) {
      const passage = edition.readings[context.readings[language]];
      assert(passage.parts.some(id => edition.parts[id].kind === 'scripture'));
      for (const id of passage.parts) assert(edition.parts[id].text.trim());
      const record = edition.records[context.record];
      assert.equal(Object.keys(record).length, 9);
      for (const night of [true, false]) {
        const steps = getSteps(record, night, UI[language]);
        assert.equal(steps.length, 7);
        assert(steps[1].reading);
        assert(steps.every(step => step.label && (step.reading || step.text?.trim())));
      }
    }
  }
  assert.match(SCRIPTURE_SOURCES.cop.title, /Horner/);
  assert.match(SCRIPTURE_SOURCES.syc.title, /Peshitta/);
});

test('civil calendars, leap days, boundaries and invalid selections', async () => {
  for (const lang of LANGUAGES) {
    for (const date of ['2026-12-20','2027-01-01','2028-02-29','2100-03-14','2100-12-31']) {
      for (const calendar of ['gregory','julian','chinese','hebrew','islamic-civil','coptic']) {
        const label = formatDisplayDate(date, lang, calendar);
        assert(label && !/undefined|NaN/.test(label));
      }
    }
    for (const date of ['2026-12-20','2101-01-01']) {
      assert.equal(resolve('roman', date, lang).state, 'outside-audited-horizon');
      assert(resolve('independent', date, lang).reading);
    }
    assert.throws(() => resolve('roman', '2100-02-29', lang));
    assert.throws(() => resolve('invalid', '2027-01-01', lang));
  }
  await assert.rejects(loadLanguage('../unknown'));
});

test('settings expose six calendars and five translated headings in each language', async () => {
  const { SETTINGS, ABOUT_COPY, CREDIT_COPY } = await import('../dist/interface.js');
  for (const language of LANGUAGES) {
    const { calendars, ...headings } = SETTINGS[language];
    assert.equal(calendars.length, 6);
    assert.equal(Object.keys(headings).length, 5);
    assert([...calendars, ...Object.values(headings)].every(value => value.trim()));
    assert(ABOUT_COPY[language].repository.trim());
    assert(CREDIT_COPY[language].digital.includes('CC BY 4.0'));
  }
});
