import { UI, COP_HEBREW_MONTHS } from './interface.js';
// SPDX-License-Identifier: MIT. Pure calendar primitives; not an approved ecclesiastical lectionary.
const Gregorian = Object.freeze({
  leap: y => y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0),
  parse(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const [y, m, d] = s.split('-').map(Number);
    const n = [31, this.leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
    return y >= 1 && m >= 1 && m <= 12 && d >= 1 && d <= n ? {
      y,
      m,
      d
    } : null;
  },
  iso(y, m, d) {
    return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  },
  date(s) {
    const p = this.parse(s);
    if (!p) return null;
    const d = new Date(0);
    d.setUTCFullYear(p.y, p.m - 1, p.d);
    d.setUTCHours(0, 0, 0, 0);
    return d;
  },
  add(s, n) {
    const d = this.date(s);
    if (!d || !Number.isSafeInteger(n)) return null;
    d.setUTCDate(d.getUTCDate() + n);
    return this.iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  },
  weekday(s) {
    return this.date(s)?.getUTCDay() ?? null;
  },
  advent(y) {
    const s = this.iso(y, 11, 27);
    return this.add(s, (7 - this.weekday(s)) % 7);
  },
  romanCycles(s) {
    const p = this.parse(s);
    if (!p) return null;
    const year = p.y + (s >= this.advent(p.y) ? 1 : 0);
    return {
      year,
      sunday: ['C', 'A', 'B'][year % 3],
      weekday: year % 2 ? 'I' : 'II'
    };
  },
  // Meeus/Jones/Butcher Gregorian computus. Primitives only; not selection of readings.
  easter(y) {
    if (!Number.isInteger(y) || y < 1583 || y > 9999) return null;
    const a = y % 19,
      b = Math.floor(y / 100),
      c = y % 100,
      d = Math.floor(b / 4),
      e = b % 4,
      f = Math.floor((b + 8) / 25),
      g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30,
      i = Math.floor(c / 4),
      k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7,
      m = Math.floor((a + 11 * h + 22 * l) / 451),
      q = h + l - 7 * m + 114;
    return this.iso(y, Math.floor(q / 31), q % 31 + 1);
  },
  // Julian computus, then conversion by actual calendar offset (no fixed 13-day shift).
  julianEaster(y) {
    if (!Number.isInteger(y) || y < 1583 || y > 9999) return null;
    const a = y % 4,
      b = y % 7,
      c = y % 19,
      d = (19 * c + 15) % 30,
      e = (2 * a + 4 * b - d + 34) % 7,
      q = d + e + 114,
      m = Math.floor(q / 31),
      day = q % 31 + 1;
    return this.add(this.iso(y, m, day), Math.floor(y / 100) - Math.floor(y / 400) - 2);
  }
});
const SYC_WEEKDAYS = ['ܚܕ ܒܫܒܐ', 'ܬܪܝܢ ܒܫܒܐ', 'ܬܠܬܐ ܒܫܒܐ', 'ܐܪܒܥܐ ܒܫܒܐ', 'ܚܡܫܐ ܒܫܒܐ', 'ܥܪܘܒܬܐ', 'ܫܒܬܐ'],
  SYC_GREGORIAN_MONTHS = ['ܟܢܘܢ ܐܚܪܝܐ', 'ܫܒܛ', 'ܐܕܪ', 'ܢܝܣܢ', 'ܐܝܪ', 'ܚܙܝܪܢ', 'ܬܡܘܙ', 'ܐܒ', 'ܐܝܠܘܠ', 'ܬܫܪܝܢ ܩܕܡܝܐ', 'ܬܫܪܝܢ ܐܚܪܝܐ', 'ܟܢܘܢ ܩܕܡܝܐ'];
// Syriac names/transliterations, with distinct intercalary Adar I/II.
const SYC_HEBREW_MONTHS = Object.freeze({
  'Tishri': 'ܬܫܪܝ',
  'Tishrei': 'ܬܫܪܝ',
  'Heshvan': 'ܚܫܘܢ',
  'Cheshvan': 'ܚܫܘܢ',
  'Kislev': 'ܟܣܠܘ',
  'Tevet': 'ܛܒܬ',
  'Shevat': 'ܫܒܛ',
  'Shvat': 'ܫܒܛ',
  'Adar': 'ܐܕܪ',
  'Adar I': 'ܐܕܪ ܩܕܡܝܐ',
  'Adar II': 'ܐܕܪ ܐܚܪܝܐ',
  'Nisan': 'ܢܝܣܢ',
  'Nissan': 'ܢܝܣܢ',
  'Iyar': 'ܐܝܪ',
  'Iyyar': 'ܐܝܪ',
  'Sivan': 'ܣܝܘܢ',
  'Tamuz': 'ܬܡܘܙ',
  'Tammuz': 'ܬܡܘܙ',
  'Av': 'ܐܒ',
  'Ab': 'ܐܒ',
  'Elul': 'ܐܠܘܠ'
});
// Gregorian civil date -> continuous integer day number -> Julian civil date.
// This includes 29 February 2100 (Julian), which has no Gregorian counterpart
// with the same month/day. No fixed day offset or timezone-dependent arithmetic.
function julianDateParts(s) {
  const {
      y,
      m,
      d
    } = Gregorian.parse(s),
    a = Math.floor((14 - m) / 12),
    Y = y + 4800 - a,
    M = m + 12 * a - 3;
  const j = d + Math.floor((153 * M + 2) / 5) + 365 * Y + Math.floor(Y / 4) - Math.floor(Y / 100) + Math.floor(Y / 400) - 32045;
  const c = j + 32082,
    q = Math.floor((4 * c + 3) / 1461),
    e = c - Math.floor(1461 * q / 4),
    n = Math.floor((5 * e + 2) / 153);
  return {
    y: q - 4800 + Math.floor(n / 10),
    m: n + 3 - 12 * Math.floor(n / 10),
    d: e - Math.floor((153 * n + 2) / 5) + 1
  };
}
const DISPLAY_DATE_OPTIONS = {
  timeZone: 'UTC',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric'
};
export function formatDisplayDate(s, l, c) {
  // The input is the already selected local civil day. UTC preserves that key.
  const date = Gregorian.date(s);
  if (l === 'cop') {
    let day,
      month,
      year,
      leap = false;
    if (c === 'gregory' || c === 'julian') {
      const p = c === 'julian' ? julianDateParts(s) : Gregorian.parse(s);
      day = p.d;
      month = p.m;
      year = p.y;
    } else {
      const f = new Intl.DateTimeFormat('en-US', {
        calendar: c,
        timeZone: 'UTC',
        numberingSystem: 'latn',
        day: 'numeric',
        month: 'numeric',
        year: 'numeric'
      });
      const x = Object.fromEntries(f.formatToParts(date).map(p => [p.type, p.value])),
        m = /^(\d+)(bis)?$/.exec(x.month);
      day = x.day;
      year = x.relatedYear || x.year;
      if (c === 'hebrew') {
        month = COP_HEBREW_MONTHS[x.month];
        if (!month) return formatDisplayDate(s, 'en', c);
      } else {
        if (!m) return formatDisplayDate(s, 'en', c);
        month = m[1];
        leap = !!m[2];
      }
    }
    const weekdays = ['Ϯⲕⲩⲣⲓⲁⲕⲏ', 'Ⲡⲓⲥⲛⲁⲩ', 'Ⲡⲓϣⲟⲙⲧ', 'Ⲡⲓϣⲧⲟⲩ', 'Ⲡⲓϯⲟⲩ', 'Ϯⲡⲁⲣⲁⲥⲕⲉⲩⲏ', 'Ⲡⲓⲥⲁⲃⲃⲁⲧⲟⲛ']; // Bohairic weekday names.
    return weekdays[date.getUTCDay()] + ' · ⲡⲓⲉϩⲟⲟⲩ ' + day + ' · ⲡⲓⲁⲃⲟⲧ ' + month + (leap ? ' (ⲛ̀ⲉϩⲟⲩⲟ)' : '') + ' · ' + year;
  }
  if (c === 'julian' || c === 'gregory') {
    const p = c === 'julian' ? julianDateParts(s) : Gregorian.parse(s);
    if (l === 'syc') return SYC_WEEKDAYS[date.getUTCDay()] + ' · ' + p.d + ' ' + SYC_GREGORIAN_MONTHS[p.m - 1] + ' ' + p.y;
    const locale = l === 'cop' ? 'en' : UI[l].locale,
      f = new Intl.DateTimeFormat(locale, {
        ...DISPLAY_DATE_OPTIONS,
        calendar: 'gregory'
      });
    if (c === 'gregory') return f.format(date);
    // Use a leap-year surrogate for month/day, but retain the actual weekday and year.
    const surrogate = new Date(Date.UTC(2000, p.m - 1, p.d));
    const weekday = f.formatToParts(date).find(x => x.type === 'weekday').value;
    const year = new Intl.NumberFormat(locale, {
      useGrouping: false
    }).format(p.y);
    return f.formatToParts(surrogate).map(x => x.type === 'weekday' ? weekday : x.type === 'year' ? year : x.value).join('');
  }
  // Some ICU locales expose Chinese month codes (M11), untranslated cycle
  // names, or the internal Coptic era label ERA1. Compose Chinese dates from
  // numeric fields, and omit only the technical era marker in the Coptic date.
  if (c === 'chinese' && l !== 'syc') {
    const fields = new Intl.DateTimeFormat('en-US', {
      calendar: c,
      timeZone: 'UTC',
      numberingSystem: 'latn',
      day: 'numeric',
      month: 'numeric',
      year: 'numeric'
    });
    const x = Object.fromEntries(fields.formatToParts(date).map(p => [p.type, p.value])),
      m = /^(\d+)(bis)?$/.exec(x.month);
    if (!m) throw Error('Unsupported Chinese month field: ' + x.month);
    const locale = l === 'cop' ? 'en' : UI[l].locale,
      n = new Intl.NumberFormat(locale, {
        useGrouping: false
      }),
      w = new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        timeZone: 'UTC',
        calendar: 'gregory'
      }).format(date),
      D = n.format(+x.day),
      M = n.format(+m[1]),
      Y = n.format(+(x.relatedYear || x.year)),
      leap = !!m[2];
    return {
      es: `${w}, día ${D} del mes lunar ${M}${leap ? ' intercalar' : ''}, ${Y}`,
      en: `${w}, day ${D} of lunar month ${M}${leap ? ' (leap)' : ''}, ${Y}`,
      zh: `农历${Y}年${leap ? '闰' : ''}${M}月${D}日 ${w}`,
      ar: `${w}، يوم ${D} من الشهر القمري ${M}${leap ? ' (كبيس)' : ''}، ${Y}`,
      ru: `${w}, ${D}-й день ${M}-го лунного месяца${leap ? ' (вставного)' : ''}, ${Y} г.`,
      he: `${w}, יום ${D} בחודש ירחי ${M}${leap ? ' (מעובר)' : ''}, ${Y}`
    }[l === 'cop' ? 'en' : l];
  }
  if (l !== 'syc') {
    const f = new Intl.DateTimeFormat(l === 'cop' ? 'en' : UI[l].locale, {
      ...DISPLAY_DATE_OPTIONS,
      calendar: c
    });
    if (c !== 'coptic') return f.format(date);
    return f.formatToParts(date).map(p => p.type === 'era' && /^ERA\d+$/.test(p.value) ? '' : p.value).join('').replace(/ +,/g, ',').trim();
  }
  // No Syriac calendar locale is supplied by the tested Intl implementation.
  // Extract calendar fields (not an English display string) and compose in Syriac.
  // Numeric lunar/Coptic months avoid speculative translations of month names.
  const f = new Intl.DateTimeFormat('en-US', {
    calendar: c,
    timeZone: 'UTC',
    numberingSystem: 'latn',
    day: 'numeric',
    month: 'numeric',
    year: 'numeric'
  });
  const p = Object.fromEntries(f.formatToParts(date).map(x => [x.type, x.value]));
  const year = p.year || p.relatedYear;
  let month;
  if (c === 'hebrew') {
    month = SYC_HEBREW_MONTHS[p.month];
    if (!month) throw Error('Unsupported Hebrew month field: ' + p.month);
  } else {
    // ICU en-US uses a numeric month followed by "bis" for an intercalary Chinese month.
    const match = /^(\d+)(bis)?$/.exec(p.month);
    if (!match) throw Error('Unsupported calendar month field: ' + p.month);
    month = 'ܝܪܚܐ ' + match[1] + (match[2] ? ' (ܕܬܘܣܦܬܐ)' : '');
  }
  return SYC_WEEKDAYS[date.getUTCDay()] + ' · ' + p.day + ' ' + month + ' · ' + year;
}
