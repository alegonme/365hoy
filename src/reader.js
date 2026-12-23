// The schedule is indexed by UTC day number from a local civil date.
// Projecting February onto a matching year preserves the independent leap cycle.
import calendar from './calendar.js';
import contexts from './contexts.js';

export const LANGUAGES = ['es', 'en', 'zh', 'ar', 'ru', 'he', 'syc', 'cop'];
export const TRACKS = Object.keys(calendar);
const editions = new Map();
const epoch = Date.UTC(2027, 0, 1);
const dayLength = 86400000;

export const isLoaded = language => editions.has(language);

export async function loadLanguage(language) {
  if (!LANGUAGES.includes(language)) throw new RangeError('Unknown language');
  if (!isLoaded(language)) {
    const { default: edition } = await import(`./editions/${language}.js`);
    editions.set(language, edition);
  }
}

export function resolve(profile, date, language) {
  if (!TRACKS.includes(profile) || !isLoaded(language)) throw new RangeError('Invalid selection');
  const timestamp = Date.parse(date + 'T00:00:00Z');
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== date || date.startsWith('0000')) {
    throw new RangeError('Invalid civil date');
  }
  let day = (timestamp - epoch) / dayLength;
  const base = { profile, date, language };
  if (profile === 'independent') {
    const year = Number(date.slice(0, 4));
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    day = (Date.parse((leap ? '2028' : '2027') + date.slice(4) + 'T00:00:00Z') - epoch) / dayLength;
  }
  const key = calendar[profile][day];
  if (key === undefined) return { ...base, state: 'outside-audited-horizon' };
  if (/^[A-E]$/.test(key)) {
    return { ...base, state: 'calendar-unavailable-or-reserved', operationalDisposition: { group: key } };
  }
  const context = contexts[key];
  const edition = editions.get(language);
  const passage = edition.readings[context.readings[language]];
  const readingParts = passage.parts.map(index => edition.parts[index]);
  const record = edition.records[context.record];
  if (!record || context.track !== profile) throw new Error('Invalid editorial binding');
  return {
    ...base, ...passage, state: 'available', positions: context.positions,
    readingParts, reading: readingParts.map(part => part.text).join('\n'),
    editorial: { record, binding: context.focusPositions ? { kind: 'focus', focusPositions: context.focusPositions } : { kind: 'exact' } }
  };
}
