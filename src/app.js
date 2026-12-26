import { SHARE_COPY, meditationText, shareMeditation } from './share.js';
import { createPreferences, preferenceKey } from './preferences.js';
import { $, el } from './dom.js';
import { renderProjectDescription, renderCredits, renderPrivacyNotice } from './about.js';
import { getSteps } from './session.js';
import { formatDisplayDate } from './dates.js';
import { watchScreen } from './wake-lock.js';
import { LANGUAGES, TRACKS, loadLanguage, isLoaded, resolve } from './reader.js';
import { PRIVACY, UI, MORE, SETTINGS, ABOUT_COPY, INTEGRATION, HOME_COPY, REFERENCE_BOOKS, SCRIPTURE_SOURCES } from './interface.js';
// 365hoy — SPDX-License-Identifier: MIT; see LICENSE. No warranty.

const validLang = v => typeof v === 'string' && LANGUAGES.includes(v);
const preferences = createPreferences(() => window.localStorage);
const legacyRemoved = preferences.removeLegacy();
const saved = preferences.read();
let remember = Boolean(saved);
let storageMessage = legacyRemoved ? '' : 'error';
let liturgy = TRACKS.includes(saved?.liturgy) ? saved.liturgy : 'roman';
const litEnabled = id => TRACKS.includes(id);

function updatePrivacy() {
  const copy = PRIVACY[lang];
  $('remember').checked = remember;
  $('rememberLabel').textContent = copy.remember;
  $('storageDetail').textContent = copy.detail;
  $('forget').textContent = copy.forget;
  $('storageStatus').textContent = copy[storageMessage] || '';
}

function persist() {
  if (!remember) return;
  if (!preferences.save({ language: lang, liturgy, civil, free })) {
    remember = false;
    preferences.clear();
    storageMessage = 'error';
  } else {
    storageMessage = '';
  }
  updatePrivacy();
}

function forget() {
  remember = false;
  storageMessage = preferences.clear() ? 'cleared' : 'error';
  updatePrivacy();
}

$('remember').onchange = () => {
  remember = $('remember').checked;
  if (remember) persist();
  else forget();
};
$('forget').onclick = forget;

// Another tab can revoke consent. Do not silently restore its settings.
window.addEventListener('storage', event => {
  if (event.key !== preferenceKey && event.key !== null) return;
  remember = false;
  storageMessage = '';
  if (lang) updatePrivacy();
});

const T = () => UI[lang],
  I = () => INTEGRATION[lang];
const trackLabel = id => I().tracks[TRACKS.indexOf(id)] || I().choose;
let lang;
const {
  keepScreen,
  releaseScreen
} = watchScreen(() => Boolean(mode));
const resolveDay = (date, track = liturgy, language = lang) => litEnabled(track) ? resolve(track, date, language) : null;
const editorialBinding = (date, track = liturgy) => resolveDay(date, track)?.editorial;
const localized = (s, track = liturgy) => editorialBinding(s, track)?.record ?? null;
const focusLabel = b => b?.kind === 'focus' ? {
  es: 'Foco contemplativo: ',
  en: 'Contemplative focus: ',
  zh: '默想重点：',
  ar: 'محور التأمل: ',
  ru: 'Тема размышления: ',
  he: 'מוקד ההגות: ',
  syc: 'ܗܪܓܐ · ',
  cop: 'Ⲙⲉⲩⲓ · '
}[lang] + formatReference({
  positions: b.focusPositions
}) : '';
let free = saved?.free === true;

function applyAbout() {
  updatePrivacy();
  const m = MORE[lang];
  $('aboutLink').textContent = m.about;
  $('aboutTitle').textContent = m.title;
  $('freeLabel').textContent = m.free;
  $('freeDetail').textContent = m.detail;
  $('aboutDone').textContent = m.done;
  $('freeAdvance').checked = free;
  applySettings();
}
$('aboutLink').onclick = () => {
  applyAbout();
  $('projectDisclosure').open = false;
  $('privacyDisclosure').open = false;
  $('translationDisclosure').open = false;
  $('licenseDisclosure').open = false;
  $('about').showModal();
  $('about').querySelector('.dialog-pages').scrollTop = 0;
};
$('aboutDone').onclick = () => $('about').close();
$('freeAdvance').onchange = () => {
  free = $('freeAdvance').checked;
  persist();
};

function applyLanguage() {
  applyAbout();
  $('readingDone').textContent = MORE[lang].done;
  $('readingDialogLabel').textContent = I().details;
  $('aboutCredits').setAttribute('aria-label', ABOUT_COPY[lang].editions);
  document.documentElement.lang = T().locale;
  document.documentElement.dir = ['ar', 'he', 'syc'].includes(lang) ? 'rtl' : 'ltr';
  document.title = lang === 'es' ? '365hoy — Evangelio y meditación' : lang === 'en' ? '365hoy — Gospel and meditation' : lang === 'zh' ? '365hoy — 福音与默想' : lang === 'ru' ? '365hoy — Евангелие и размышление' : lang === 'he' ? '365hoy — הבשורה והגות' : lang === 'cop' ? '365hoy — Ⲡⲓⲉⲩⲁⲅⲅⲉⲗⲓⲟⲛ' : lang === 'syc' ? '365hoy — ܐܘܢܓܠܝܘܢ' : '365hoy — الإنجيل والتأمل';
  $('pageTitle').textContent = document.title;
  // Separate the number in the spoken label to match the two parts of the logo.
  $('brand').setAttribute('aria-label', T().home.replace('365hoy', '365 hoy'));
  $('timer').setAttribute('aria-label', T().timer);
  $('languages').setAttribute('aria-label', T().lang);
  document.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  document.querySelectorAll('[data-mode]').forEach(b => b.querySelector('.action-label').textContent = T()[b.dataset.mode]);
}
const localISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// Date display only. The local Gregorian ISO key for the Gospel is never changed.
const CIVILS = ['gregory', 'chinese', 'hebrew', 'islamic-civil', 'julian', 'coptic'];
const calendarSupported = c => {
  if (c === 'julian') return true;
  try {
    return new Intl.DateTimeFormat('en', {
      calendar: c
    }).resolvedOptions().calendar === c;
  } catch {
    return false;
  }
};
const savedCivil = saved?.civil;
let civil = CIVILS.includes(savedCivil) && calendarSupported(savedCivil) ? savedCivil : 'gregory';
const fmt = s => formatDisplayDate(s, lang, civil);

function applySettings() {
  const a = SETTINGS[lang];
  ['settingsTitle', 'litLabel', 'civilLabel', 'translationTitle', 'licenseTitle'].forEach(id => $(id).textContent = a[id]);
  const c = ABOUT_COPY[lang];
  $('civilDetail').textContent = c.civil;
  $('translationDisclaimer').textContent = c.review;
  renderProjectDescription(lang);
  renderPrivacyNotice(lang);
  const lit = $('litCalendar');
  const placeholder = new Option(I().choose, '');
  placeholder.disabled = true;
  lit.replaceChildren(placeholder, ...TRACKS.map(id => new Option(trackLabel(id), id)));
  lit.value = liturgy || '';
  $('litVariantGroup').hidden = true;
  $('litDetail').textContent = liturgy === 'independent' ? c.ind : c.lit;
  const sel = $('civilCalendar');
  sel.replaceChildren(...CIVILS.map((c, i) => {
    const o = new Option(a.calendars[i], c);
    o.disabled = !calendarSupported(c);
    return o;
  }));
  sel.value = civil;
}

function selectLiturgy(id) {
  if (mode || !litEnabled(id)) {
    applySettings();
    return;
  }
  liturgy = id;
  continuityDate = null;
  persist();
  renderHome();
}
$('litCalendar').onchange = () => selectLiturgy($('litCalendar').value);
$('civilCalendar').onchange = () => {
  const c = $('civilCalendar').value;
  if (CIVILS.includes(c) && calendarSupported(c)) {
    civil = c;
    persist();
    $('date').textContent = fmt(today);
    $('date').dir = lang === 'syc' ? 'rtl' : 'auto';
    fit();
  }
};
const palette = {
  home: {
    bg: '#dce4df',
    sky: '#f7f6ed',
    mid: '#e9ede6',
    ink: '#303c37',
    muted: '#56635c',
    accent: '#53695c',
    line: '#bec9c0',
    light: '#a7a37a',
    orb1: '#f9edce',
    orb2: '#77938b',
    halo: '#c5c4a0',
    button: '#354b40',
    buttonink: '#fffdf6'
  },
  connect: {
    bg: '#e9d3af',
    sky: '#fff9e9',
    mid: '#f8e8cc',
    ink: '#39352d',
    muted: '#68563e',
    accent: '#8b602b',
    line: '#d1b78e',
    light: '#d8a64f',
    orb1: '#fff1c5',
    orb2: '#d7a344',
    halo: '#e4ba66',
    button: '#55402b',
    buttonink: '#fffaf1'
  },
  disconnect: {
    bg: '#111c28',
    sky: '#26394a',
    mid: '#1b2836',
    ink: '#eeebe1',
    muted: '#bbc7d1',
    accent: '#c7d2df',
    line: '#43515e',
    light: '#a8bdcf',
    orb1: '#26394a',
    orb2: '#111c28',
    halo: '#829ab4',
    button: '#e6e1d5',
    buttonink: '#25313c'
  }
};
// The stable palette is the only mode; no intermediate light/dark colour interpolation.
let lastPaint = '';

function paint(target = 'home') {
  if (target === lastPaint) return;
  lastPaint = target;
  const p = {
      ...palette[target],
      'glyph-halo': 'none',
      'button-edge': 'none'
    },
    root = document.documentElement.style;
  for (const k in p) root.setProperty('--' + k, p[k]);
  document.querySelector('meta[name=theme-color]').content = p.bg;
}
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let today = localISO(),
  mode = null,
  steps = [],
  index = 0,
  frame = null,
  deadline = 0;

function positionReference() {
  $('reference').style.marginTop = '0px';
}
// stable reading composition, fixed readable font per viewport and balanced pages.
let readingOffset = 0,
  readingEnd = 0,
  readingPlan = [],
  readingGeometry = '';

function readingText() {
  return activeReading?.reading || '';
}

function renderReadingSlice(p, value, size, start = readingOffset) {
  const end = start + value.length;
  let offset = 0;
  const frag = document.createDocumentFragment();
  for (const [i, part] of activeReading.readingParts.entries()) {
    if (i) {
      if (offset >= start && offset < end) frag.append(document.createTextNode('\n'));
      offset++;
    }
    const a = Math.max(0, start - offset),
      b = Math.min(part.text.length, end - offset);
    if (a < b) {
      const text = part.text.slice(a, b);
      if (part.kind !== 'scripture') {
        const span = el('span', text, 'editorial-gap');
        span.setAttribute('aria-label', part.kind === 'editorial-gap' ? I().gap : I().omitted);
        frag.append(span);
      } else if (part.provenanceLabel || part.notices?.length) {
        const span = el('span', text, 'source-segment');
        span.title = [part.provenanceLabel, ...(part.notices || [])].filter(Boolean).join(' · ');
        frag.append(span);
      } else frag.append(document.createTextNode(text));
    }
    offset += part.text.length;
    if (offset >= end) break;
  }
  p.replaceChildren(frag);
  p.style.fontSize = size + 'px';
}

function safeReadingBoundary(pos) {
  let offset = 0;
  for (const [i, part] of activeReading.readingParts.entries()) {
    if (i) offset++;
    if (part.kind !== 'scripture' && pos > offset && pos < offset + part.text.length) return false;
    offset += part.text.length;
  }
  return true;
}
// Permit opening punctuation and dialogue dashes at a page start, but never
// closing/other punctuation (including Arabic, Chinese, Hebrew and Syriac marks).

function readingPunctuationBoundary(text, pos) {
  const after = String.fromCodePoint(text.codePointAt(pos));
  if (/\s/u.test(after)) return false;
  const before = text.slice(0, pos).trimEnd();
  const opens = c => /[\p{Ps}\p{Pi}¿¡]/u.test(c);
  // Straight quotes can open or close: identify an opening quote by its context.
  const quote = c => c === '"' || c === "'";
  const openingQuoteAt = i => i === 0 || /[\s\p{Ps}\p{Pi}¿¡\p{Pd}]/u.test(text[i - 1]);
  if (/\p{P}/u.test(after) && !opens(after) && !/\p{Pd}/u.test(after) && !(quote(after) && openingQuoteAt(pos))) return false;
  const prev = Array.from(before).at(-1) || '';
  if (opens(prev) || quote(prev) && openingQuoteAt(before.length - 1)) return false;
  return true;
}
const READING_PAGE = {
  es: (a, b) => `${a} de ${b}`,
  en: (a, b) => `${a} of ${b}`,
  zh: (a, b) => `第 ${a} / ${b} 页`,
  ar: (a, b) => `${a} من ${b}`,
  ru: (a, b) => `${a} из ${b}`,
  he: (a, b) => `${a} מתוך ${b}`,
  syc: (a, b) => `${a} ܡܢ ${b}`,
  cop: (a, b) => `${a} / ${b}`
};

function pageLabel(a, b) {
  const fmt = new Intl.NumberFormat(T().locale, {
    useGrouping: false
  });
  return READING_PAGE[lang](fmt.format(a), fmt.format(b));
}

function fitReading() {
  const app = $('app'),
    st = $('step'),
    area = st.querySelector('.reading-area'),
    p = area.querySelector('.scripture'),
    counter = st.querySelector('.reading-page');
  const text = readingText(),
    size = parseFloat(getComputedStyle(p).fontSize),
    a = area.getBoundingClientRect();
  const show = (start, end) => renderReadingSlice(p, text.slice(start, end), size, start);
  const fits = () => p.getBoundingClientRect().height <= area.clientHeight + .25 && p.scrollWidth <= p.clientWidth + 1 && area.clientHeight > 0;
  const key = [Math.round(a.width * 100), Math.round(a.height * 100), size, getComputedStyle(p).lineHeight, lang].join('|');
  let page = readingPlan.indexOf(readingOffset);
  if (readingGeometry !== key || page < 0 || page >= readingPlan.length - 1) {
    // Preserve already completed pages on a resize, and rebalance the unread suffix.
    const prefix = readingPlan.filter(x => x < readingOffset),
      remaining = text.slice(readingOffset),
      bounds = [readingOffset];
    if (typeof Intl.Segmenter === 'function') {
      for (const part of new Intl.Segmenter(T().locale, {
        granularity: 'word'
      }).segment(remaining)) bounds.push(readingOffset + part.index + part.segment.length);
    } else {
      let pos = readingOffset;
      for (const part of remaining.match(/\s+|[^\s]+/gu) || []) {
        pos += part.length;
        bounds.push(pos);
      }
    }
    // punctuation belongs to its neighbouring text, not to an orphan page.
    // Filter legal cuts before capacity calculation, balancing and resize replanning.
    const cuts = bounds.filter((v, i) => i === 0 || v === text.length || safeReadingBoundary(v) && readingPunctuationBoundary(text, v));
    const last = cuts.length - 1,
      cache = new Map();
    const can = (i, j) => {
      if (i === j) return true;
      const k = i + ':' + j;
      if (!cache.has(k)) {
        show(cuts[i], cuts[j]);
        cache.set(k, fits());
      }
      return cache.get(k);
    };
    function furthest(i) {
      let lo = i,
        hi = last;
      while (lo < hi) {
        const m = Math.ceil((lo + hi) / 2);
        if (can(i, m)) lo = m;else hi = m - 1;
      }
      return lo;
    }
    function earliest(j) {
      let lo = 0,
        hi = j;
      while (lo < hi) {
        const m = Math.floor((lo + hi) / 2);
        if (can(m, j)) hi = m;else lo = m + 1;
      }
      return lo;
    }
    const greedy = [0];
    while (greedy.at(-1) < last) {
      const i = greedy.at(-1),
        j = furthest(i);
      if (j === i) break;
      greedy.push(j);
    }
    if (greedy.at(-1) !== last) {
      readingPlan = [...prefix, readingOffset, text.length];
      readingGeometry = '';
      show(readingOffset, text.length);
      readingEnd = text.length;
      counter.textContent = pageLabel(prefix.length + 1, prefix.length + 1);
      app.classList.add('overflow-ok');
      return;
    }
    // Minimum page count at the chosen font, then balance character counts across pages.
    // Reverse capacities constrain the cuts so the remaining pages can still fit.
    const n = greedy.length - 1,
      reverse = [last];
    function balance(count) {
      while (reverse.length <= count) reverse.push(earliest(reverse.at(-1)));
      const plan = [0];
      for (let k = 0; k < count - 1; k++) {
        const i = plan.at(-1),
          left = count - k,
          lo = Math.max(i + 1, reverse[left - 1]),
          hi = Math.min(furthest(i), last - (left - 1));
        if (lo > hi) return null;
        const target = cuts[i] + (text.length - cuts[i]) / left;
        let best = lo,
          bestCost = Infinity;
        for (let j = lo; j <= hi; j++) {
          const dist = Math.abs(cuts[j] - target),
            ideal = (text.length - cuts[i]) / left;
          const sentence = /[.!?。！？؛;܀܁܂܃܄][”’»」』"']*\s*$/u.test(text.slice(Math.max(cuts[i], cuts[j] - 12), cuts[j])) || /\n\s*$/u.test(text.slice(Math.max(cuts[i], cuts[j] - 12), cuts[j]));
          const cost = dist - (sentence && dist <= ideal * .10 ? ideal * .05 : 0);
          if (cost < bestCost) {
            best = j;
            bestCost = cost;
          }
        }
        plan.push(best);
      }
      plan.push(last);
      return plan.slice(1).every((j, k) => can(plan[k], j)) ? plan : null;
    }
    const ratio = plan => {
      const lengths = plan.slice(1).map((j, i) => cuts[j] - cuts[plan[i]]);
      return Math.min(...lengths) / Math.max(...lengths);
    };
    let balanced = balance(n) || greedy;
    // Very tight pages can force unequal cuts. Prefer a slightly longer plan only
    // if it materially improves the shortest-to-longest page ratio.
    if (n > 1 && ratio(balanced) < .75) {
      const extra = Math.max(1, Math.ceil(n * .05)),
        candidate = balance(Math.min(last, n + extra));
      if (candidate && ratio(candidate) > ratio(balanced) + .10) balanced = candidate;
    }
    readingPlan = [...prefix, ...balanced.map(i => cuts[i])];
    readingGeometry = key;
    page = prefix.length;
  }
  readingEnd = readingPlan[page + 1];
  show(readingOffset, readingEnd);
  counter.textContent = pageLabel(page + 1, readingPlan.length - 1);
  $('next').textContent = readingEnd < text.length ? T().next : index === steps.length - 1 ? T().finish : T().next;
  if (!fits()) app.classList.add('overflow-ok');
}

function fitLanguageRow() {
  const row = $('languages');
  if ($('home').hidden) return;
  row.style.removeProperty('--lang-size');
  const buttons = [...row.children];
  for (const button of buttons) {
    if (!button.dataset.fullLabel) {
      button.dataset.fullLabel = button.textContent;
      button.setAttribute('aria-label', button.textContent);
    }
    if (button.textContent !== button.dataset.fullLabel) button.textContent = button.dataset.fullLabel;
  }
  const available = row.clientWidth;
  const fits = () => Array.from(row.children).reduce((sum, e) => sum + e.getBoundingClientRect().width, 0) + parseFloat(getComputedStyle(row).columnGap) * (buttons.length - 1) <= available + .25;
  if (!fits()) {
    let lo = 9,
      hi = 13;
    row.style.setProperty('--lang-size', lo + 'px');
    if (fits()) {
      for (let i = 0; i < 9; i++) {
        let m = (lo + hi) / 2;
        row.style.setProperty('--lang-size', m + 'px');
        if (fits()) lo = m;else hi = m;
      }
      row.style.setProperty('--lang-size', Math.floor(lo * 100) / 100 + 'px');
    } else {
      const compact = ['ES', 'EN', '中文', 'عر', 'RU', 'עב', 'ܣܘ', 'ⲬⲎ'];
      buttons.forEach((b, i) => b.textContent = compact[i]);
      row.style.setProperty('--lang-size', '11px');
    }
  }
}

function fit(recenter = true) {
  const app = $('app'),
    panel = mode ? $('session') : $('home');
  app.classList.toggle('session-active', !!mode);
  app.classList.remove('overflow-ok', 'compact');
  panel.style.setProperty('--f', '1');
  // The layout viewport can exceed the visible viewport on mobile browser chrome.
  const vv = window.visualViewport;
  app.style.height = vv && Math.abs(vv.scale - 1) < .01 && vv.height < innerHeight - 1 ? Math.floor(vv.height) + 'px' : '';
  if (!mode) fitLanguageRow();
  const fits = () => {
    if (!mode) positionReference();
    const end = panel.lastElementChild.getBoundingClientRect().bottom;
    const limit = app.getBoundingClientRect().bottom - parseFloat(getComputedStyle(app).paddingBottom);
    if (mode) {
      const st = $('step');
      return end <= limit + 1 && Array.from(st.children).filter(el => !el.classList.contains('sr') && !el.hidden).every(el => el.getBoundingClientRect().bottom <= st.getBoundingClientRect().bottom + 1 && el.getBoundingClientRect().top >= st.getBoundingClientRect().top - 1);
    }
    const hb = $('homebody');
    return end <= limit + 1 && hb.scrollHeight <= hb.clientHeight + 1 && Array.from(hb.children).filter(el => !el.hidden).every(el => el.getBoundingClientRect().bottom <= hb.getBoundingClientRect().bottom + 1 && el.getBoundingClientRect().top >= hb.getBoundingClientRect().top - 1);
  };
  if (mode && steps[index]?.reading) {
    const p = $('step').querySelector('.scripture');
    p.style.removeProperty('font-size');
    fitReading();
    if (app.classList.contains('overflow-ok')) {
      app.classList.remove('overflow-ok');
      app.classList.add('compact');
      p.style.removeProperty('font-size');
      fitReading();
    }
    if (recenter !== false) centerJourney(false);
    return;
  }
  if (!fits()) {
    app.classList.add('compact');
    if (!mode) fitLanguageRow();
  }
  if (!fits()) {
    let lo = .78,
      hi = 1;
    panel.style.setProperty('--f', lo);
    if (fits()) {
      for (let i = 0; i < 8; i++) {
        let m = (lo + hi) / 2;
        panel.style.setProperty('--f', m);
        if (fits()) lo = m;else hi = m;
      }
      panel.style.setProperty('--f', lo);
    } else {
      panel.style.setProperty('--f', '1');
      app.classList.add('overflow-ok');
      app.style.height = 'auto';
    }
  }
  if (mode && recenter !== false) centerJourney(false);else if (!mode) positionReference();
}

function formatReference(r) {
  if (!r?.positions?.length) return r?.reference || '';
  const groups = [];
  for (const pos of r.positions) {
    const [b, c, v] = pos.split('.');
    const prev = groups.at(-1),
      m = /^(\d+)([a-z]?)$/.exec(v);
    if (!m) return r.reference;
    const n = +m[1],
      suffix = m[2];
    if (prev && prev.b === b && prev.c === c && !prev.lastSuffix && !suffix && n === prev.last + 1) {
      prev.last = n;
      continue;
    }
    groups.push({
      b,
      c,
      first: n,
      last: n,
      firstSuffix: suffix,
      lastSuffix: suffix
    });
  }
  return groups.map(g => REFERENCE_BOOKS[lang][['MAT', 'MRK', 'LUK', 'JHN'].indexOf(g.b)] + ' ' + g.c + ':' + g.first + g.firstSuffix + (g.first === g.last ? '' : '–' + g.last)).join('; ');
}
// A voluntary choice for the next session only; never saved as liturgical preference.
let continuityDate = null;
const effectiveTrack = () => continuityDate === today ? 'independent' : liturgy;
const publicCopy = () => HOME_COPY[lang];

function unavailableReason(r) {
  const c = publicCopy();
  if (!r) return lang === 'syc' ? c.unavailable : I().choose;
  if (r.state === 'outside-audited-horizon') return c.outside;
  if (r.state === 'calendar-unavailable-or-reserved') {
    const group = r.operationalDisposition?.group;
    if (group && 'ABCDE'.includes(group)) return c.reasons['ABCDE'.indexOf(group)];
  }
  return c.unavailable;
}

function offerIndependent(r) {
  return !!r && r.profile !== 'independent' && r.state !== 'available' && resolveDay(today, 'independent')?.state === 'available' && !!localized(today, 'independent');
}

function chooseIndependent() {
  if (mode || $('home').hasAttribute('aria-busy')) return;
  const now = localISO();
  if (now !== today) {
    renderHome();
    return;
  }
  if (!offerIndependent(resolveDay(today, liturgy))) return;
  continuityDate = today;
  renderHome();
  $('reference').focus({
    preventScroll: true
  });
}

function renderDetails(r) {
  const area = $('readingDetails');
  area.replaceChildren();
  if (!r) return;
  const field = (key, value) => {
    if (!value || Array.isArray(value) && !value.length) return;
    const p = el('p', '');
    p.append(el('strong', key + ': '), document.createTextNode(Array.isArray(value) ? value.join(', ') : String(value)));
    p.dir = 'auto';
    area.append(p);
  };
  field(T().gospel, formatReference(r));
  field(I().copyright, SCRIPTURE_SOURCES[lang].title);
  const e = editorialBinding(r.date, r.profile),
    f = focusLabel(e?.binding);
  if (f) area.append(el('p', f));
  if (r.profile === 'independent') area.append(el('p', I().ind));
  if (r.calendarDecision) {
    const n = r.calendarDecision;
    if (n) area.append(el('p', n));
  }
  if (r.documentaryNote) area.append(el('p', r.documentaryNote));
  if (r.planNotice?.message || r.planNotice?.text) area.append(el('p', r.planNotice.message || r.planNotice.text));
  if (r.planNotice || r.requiresStructuredPresentation || r.sourceMarkers?.length) {
    field(I().physical, r.presentedPhysicalPositions);
  }
  for (const marker of r.sourceMarkers || []) area.append(el('p', marker));
  field(I().omitted, r.omittedPositions);
  if (r.requiresStructuredPresentation) area.append(el('p', I().gap));
}

function renderHome() {
  setLight(-1);
  applyLanguage();
  today = localISO();
  if (continuityDate !== today) continuityDate = null;
  const track = effectiveTrack(),
    d = localized(today, track),
    r = resolveDay(today, track),
    t = T(),
    c = publicCopy();
  $('date').textContent = fmt(today);
  $('date').dir = lang === 'syc' ? 'rtl' : 'auto';
  $('trackName').textContent = trackLabel(track);
  const ref = $('reference');
  ref.replaceChildren();
  ref.tabIndex = -1;
  if (r?.state === 'available' && r.reference) {
    ref.append(document.createTextNode(t.todayGospel), el('strong', formatReference(r)));
    if (!d) {
      const b = el('button', t.read, 'subtle');
      b.onclick = () => startRead(today, track);
      ref.append(b);
    }
  } else {
    const reason = unavailableReason(r),
      message = lang === 'zh' ? c.unavailablePrefix + '（' + reason + '）。' : c.unavailablePrefix + ' (' + reason + ').';
    if (offerIndependent(r)) {
      const b = el('button', '', 'reference-choice');
      b.type = 'button';
      b.append(el('span', message, 'reference-status'), document.createTextNode(' '), el('span', c.continue, 'reference-continue'));
      b.onclick = chooseIndependent;
      ref.append(b);
    } else ref.append(el('p', message, 'reference-reason'));
  }
  document.querySelectorAll('[data-mode]').forEach(b => b.disabled = !d);
  $('note').textContent = c.tagline;
  $('note').hidden = false;
  renderDetails(r);
  renderCredits(lang);
  paint();
  fit();
}
let panelAnimations = [],
  panelEpoch = 0,
  activeReading = null;

function unfreeze(p) {
  p.classList.remove('frozen');
  for (const k of ['top', 'left', 'width', 'height', 'opacity']) p.style.removeProperty(k);
  p.inert = false;
}

function clearPanelAnimations() {
  panelEpoch++;
  for (const a of panelAnimations) a.cancel();
  panelAnimations = [];
  for (const p of [$('home'), $('session')]) unfreeze(p);
}

function freeze(p) {
  const r = p.getBoundingClientRect();
  p.style.top = r.top + 'px';
  p.style.left = r.left + 'px';
  p.style.width = r.width + 'px';
  p.style.height = r.height + 'px';
  p.classList.add('frozen');
  p.inert = true;
}

function dissolve(outgoing, incoming) {
  const ticket = panelEpoch;
  incoming.hidden = false;
  incoming.inert = false;
  if (reduce() || !incoming.animate) {
    outgoing.hidden = true;
    unfreeze(outgoing);
    incoming.style.opacity = '';
    return;
  }
  const out = outgoing.animate([{
    opacity: 1
  }, {
    opacity: 0
  }], {
    duration: 500,
    easing: 'ease-in-out',
    fill: 'forwards'
  });
  const enter = incoming.animate([{
    opacity: 0
  }, {
    opacity: 1
  }], {
    duration: 650,
    delay: 350,
    easing: 'ease-in-out',
    fill: 'both'
  });
  panelAnimations = [out, enter];
  out.onfinish = () => {
    if (ticket !== panelEpoch) return;
    outgoing.hidden = true;
    out.cancel();
    unfreeze(outgoing);
  };
  enter.onfinish = () => {
    if (ticket !== panelEpoch) return;
    incoming.style.opacity = '';
    enter.cancel();
    panelAnimations = [];
  };
}

function start(m, s = today, track = liturgy) {
  if (!['connect', 'disconnect'].includes(m) || !localized(s, track) || mode) return;
  activeReading = resolveDay(s, track);
  if (activeReading?.state !== 'available') return;
  clearPanelAnimations();
  freeze($('home'));
  mode = m;
  void keepScreen();
  steps = getSteps(localized(s, track), m === 'disconnect', T());
  steps[2].extra = focusLabel(editorialBinding(s, track)?.binding);
  index = 0;
  paint();
  $('session').style.opacity = '0';
  $('session').hidden = false;
  $('date').textContent = fmt(s);
  $('modeLabel').textContent = (track !== liturgy ? trackLabel(track) + ' · ' : '') + T()[m];
  history.pushState({
    session: true
  }, '');
  renderStep();
  dissolve($('home'), $('session'));
}

function startRead(s = today, track = liturgy) {
  if (mode) return;
  const r = resolveDay(s, track);
  if (r?.state !== 'available') return;
  activeReading = r;
  clearPanelAnimations();
  freeze($('home'));
  mode = 'read';
  steps = [{
    label: T().steps[1],
    reading: true
  }];
  index = 0;
  paint();
  $('session').style.opacity = '0';
  $('session').hidden = false;
  $('date').textContent = fmt(s);
  $('modeLabel').textContent = (track !== liturgy ? trackLabel(track) + ' · ' : '') + T().gospel;
  history.pushState({
    session: true
  }, '');
  renderStep();
  dissolve($('home'), $('session'));
}

function stopTimer() {
  if (frame !== null) cancelAnimationFrame(frame);
  frame = null;
  deadline = 0;
}

function home() {
  $('app').classList.remove('reading-active', 'read-only');
  releaseScreen();
  stopTimer();
  clearPanelAnimations();
  mode = null;
  activeReading = null;
  continuityDate = null;
  $('session').hidden = true;
  $('shareMeditation').hidden = true;
  $('shareStatus').textContent = '';
  $('home').hidden = false;
  renderHome();
  window.scrollTo(0, 0);
  $('brand').focus({
    preventScroll: true
  });
  if (!reduce() && $('home').animate) $('home').animate([{
    opacity: 0
  }, {
    opacity: 1
  }], {
    duration: 500,
    easing: 'ease-out'
  });
}

function exit() {
  if (mode) {
    home();
    if (history.state?.session) history.back();
  }
}

function centerJourney(animate = true) {
  const tr = $('track'),
    a = tr.querySelector('.active');
  if (!a) return;
  const x = $('journey').clientWidth / 2 - (a.getBoundingClientRect().left - tr.getBoundingClientRect().left) - a.offsetWidth / 2;
  if (!animate || reduce()) {
    tr.style.transition = 'none';
    tr.style.transform = `translateX(${x}px)`;
    tr.getBoundingClientRect();
    tr.style.transition = '';
  } else tr.style.transform = `translateX(${x}px)`;
}

function renderJourney() {
  const tr = $('track');
  if (index === 0 || tr.children.length !== steps.length) {
    tr.replaceChildren(...steps.map((s, i) => el('span', s.label, 'journey-item' + (i === index ? ' active' : ''))));
    centerJourney(false);
  } else {
    const children = Array.from(tr.children),
      old = children.map(e => ({
        r: e.getBoundingClientRect(),
        active: e.classList.contains('active')
      }));
    children.forEach((e, i) => {
      e.getAnimations().forEach(a => a.cancel());
      e.classList.toggle('active', i === index);
    });
    centerJourney(false);
    if (!reduce()) children.forEach((e, i) => {
      const r = e.getBoundingClientRect(),
        o = old[i],
        dx = o.r.left + o.r.width / 2 - r.left - r.width / 2,
        sy = o.r.height / r.height;
      e.animate([{
        transform: `translateX(${dx}px) scale(${sy})`,
        opacity: o.active ? 1 : .75
      }, {
        transform: 'translateX(0) scale(1)',
        opacity: 1
      }], {
        duration: 720,
        easing: 'cubic-bezier(.22,.75,.25,1)'
      });
    });
  }
}

function setLight(i) {
  const configs = [[15, 35, .88], [12, 32, .82], [8, 30, .72], [17, 42, .89], [13, 36, .83], [9, 29, .92], [5, 45, .58], [12, 34, .75]],
    c = configs[i + 1] || configs[0],
    orb = $('orb');
  orb.style.setProperty('--core', c[0] + '%');
  orb.style.setProperty('--spread', c[1] + '%');
  orb.style.setProperty('--glow-opacity', c[2]);
}

function renderStep() {
  stopTimer();
  setLight(index);
  const s = steps[index],
    box = $('step');
  $('app').classList.toggle('reading-active', !!s.reading);
  $('app').classList.toggle('read-only', mode === 'read');
  $('status').textContent = '';
  $('shareStatus').textContent = '';
  $('shareMeditation').hidden = !['connect', 'disconnect'].includes(mode) || index !== steps.length - 1;
  $('shareLabel').textContent = SHARE_COPY[lang][0];
  $('next').textContent = index === steps.length - 1 ? T().finish : T().next;
  $('next').disabled = !!s.seconds && !free;
  $('timer').hidden = !s.seconds;
  box.replaceChildren(el('h1', s.label, 'sr'), el('p', s.reading ? readingText() : s.text, s.reading ? 'scripture' : ''));
  readingOffset = readingEnd = 0;
  readingPlan = [];
  readingGeometry = '';
  if (s.reading) {
    const r = activeReading;
    const notices = [];
    if (r.calendarDecision) notices.push(r.calendarDecision);
    if (r.planNotice || r.sourceMarkers?.length || r.requiresStructuredPresentation || r.omittedPositions?.length || r.documentaryNote) notices.push(I().notice);
    if (r.planNotice?.message) notices.push(r.planNotice.message);
    if (r.language !== 'cop') for (const marker of r.sourceMarkers || []) notices.push(marker);
    if (r.omittedPositions?.length) notices.push(I().omitted + ': ' + r.omittedPositions.join(', '));
    if (r.requiresStructuredPresentation) notices.push(I().gap);
    if (r.language === 'cop' && r.sourceMarkers?.length) notices.push('Horner · ' + r.sourceMarkers.length + ' ⲛ̀ⲥⲉⲃⲉ (ⲁⲛⲁⲩ ⲉ̀ⲛⲓⲥⲉⲃⲉ)');
    const scripture = box.querySelector('.scripture'),
      head = el('div', '', 'reading-heading'),
      ref = el('p', formatReference(r), 'reading-reference');
    ref.dir = 'auto';
    head.append(ref);
    if (notices.filter(Boolean).length) head.append(el('p', notices.filter(Boolean).join(' · '), 'reading-notice'));
    const area = el('div', '', 'reading-area');
    area.append(scripture);
    const footer = el('div', '', 'reading-footer'),
      counter = el('p', pageLabel(1, 1), 'reading-page');
    counter.setAttribute('aria-live', 'polite');
    counter.setAttribute('aria-atomic', 'true');
    const detail = el('button', I().details, 'subtle session-details');
    detail.type = 'button';
    detail.onclick = () => {
      renderDetails(activeReading);
      $('readingDialog').showModal();
    };
    footer.append(counter, detail);
    box.append(head, area, footer);
  }
  if (!s.reading && s.extra) box.append(el('p', s.extra, 'secondary'));
  renderJourney();
  fit(false);
  box.focus({
    preventScroll: true
  });
  if (s.seconds) begin(s.seconds, !!s.transition);
}

function begin(seconds, isTransition) {
  const timer = $('timer'),
    fill = $('fill'),
    next = $('next');
  fill.style.transform = 'scaleX(1)';
  timer.setAttribute('aria-valuenow', '100');
  $('status').textContent = free ? MORE[lang].free : T().begin.replace('{n}', seconds);
  deadline = performance.now() + seconds * 1000;
  if (isTransition) paint(mode);
  let last = -1;
  function update(now) {
    const left = Math.max(0, deadline - now),
      ratio = Math.min(1, left / (seconds * 1000)),
      pct = Math.ceil(ratio * 100);
    if (reduce()) {
      const whole = Math.ceil(left / 1000);
      if (whole !== last) {
        fill.style.transform = `scaleX(${whole / seconds})`;
        last = whole;
      }
    } else {
      fill.style.transform = `scaleX(${ratio})`;
    }
    if (timer.getAttribute('aria-valuenow') !== String(pct)) timer.setAttribute('aria-valuenow', pct);
    if (left > 0) frame = requestAnimationFrame(update);else {
      fill.style.transform = 'scaleX(0)';
      frame = null;
      next.disabled = false;
      if (isTransition) paint(mode);
      $('status').textContent = T().end;
    }
  }
  frame = requestAnimationFrame(update);
}
// Keep information and preference controls intact; give the user explicit page navigation.
const PAGE_NAV = {
  es: ['Anterior', 'Siguiente'],
  en: ['Previous', 'Next'],
  zh: ['上一页', '下一页'],
  ar: ['السابق', 'التالي'],
  ru: ['Назад', 'Далее'],
  he: ['הקודם', 'הבא'],
  syc: ['ܕܩܕܡ', 'ܕܒܬܪ'],
  cop: ['Ⲉⲡⲁϩⲟⲩ', 'Ⲉϩⲣⲏⲓ']
};

function installDialogPages(dialog, done) {
  const heading = dialog.firstElementChild,
    body = el('div', '', 'dialog-pages'),
    footer = el('div', '', 'dialog-footer'),
    nav = el('div', '', 'dialog-pagination');
  body.tabIndex = 0;
  body.setAttribute('role', 'region');
  body.setAttribute('aria-labelledby', heading.id);
  for (const child of [...dialog.children]) if (child !== heading && child !== done) body.append(child);
  const prev = el('button', '', 'dialog-prev'),
    next = el('button', '', 'dialog-next');
  prev.type = next.type = 'button';
  nav.append(prev, next);
  footer.append(nav, done);
  dialog.append(body, footer);
  let pending = false;
  function update() {
    pending = false;
    if (!dialog.open) return;
    [prev.textContent, next.textContent] = PAGE_NAV[lang];
    const full = body.scrollHeight > body.clientHeight + 1;
    nav.hidden = !full;
    // The navigation row itself changes available height. Once visible, retain it unless the full text fits even with the row.
    const max = Math.max(0, body.scrollHeight - body.clientHeight);
    prev.disabled = body.scrollTop <= 1;
    next.disabled = body.scrollTop >= max - 1;
  }
  function queue() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(update);
    }
  }
  const advance = direction => {
    const delta = Math.max(1, body.clientHeight - 24);
    body.scrollTop += direction * delta;
    update();
  };
  prev.onclick = () => advance(-1);
  next.onclick = () => advance(1);
  body.addEventListener('scroll', queue, {
    passive: true
  });
  body.addEventListener('toggle', queue, true);
  body.addEventListener('change', queue);
  body.addEventListener('focusin', queue);
  window.addEventListener('resize', queue);
  window.visualViewport?.addEventListener('resize', queue);
  new MutationObserver(() => {
    if (dialog.open) {
      body.scrollTop = 0;
      nav.hidden = false;
      queue();
    }
  }).observe(dialog, {
    attributes: true,
    attributeFilter: ['open']
  });
  new ResizeObserver(queue).observe(body);
  new MutationObserver(queue).observe(body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['open', 'hidden']
  });
}

function installAboutScroll() {
  const dialog = $('about'),
    heading = $('aboutTitle'),
    done = $('aboutDone'),
    body = el('div', '', 'dialog-pages'),
    footer = el('div', '', 'dialog-footer');
  body.tabIndex = 0;
  body.setAttribute('role', 'region');
  body.setAttribute('aria-labelledby', heading.id);
  for (const child of [...dialog.children]) if (child !== heading && child !== done) body.append(child);
  footer.append(done);
  dialog.append(body, footer);
}
let requestNumber = 0;
async function setLanguage(next, userSelection = true) {
  if (!validLang(next) || mode) return;
  const request = ++requestNumber;
  $('home').setAttribute('aria-busy', 'true');
  document.querySelectorAll('[data-mode]').forEach(button => button.disabled = true);
  $('aboutLink').disabled = true;
  try {
    await loadLanguage(next);
  } catch (error) {
    if (request === requestNumber) {
      $('home').removeAttribute('aria-busy');
      console.error(error);
      // A failed switch must leave the previous edition and settings usable.
      const ready = isLoaded(lang);
      if (ready) {
        $('aboutLink').disabled = false;
        renderHome();
      }
      const message = el('span', 'Unable to load this language. Select another language or reload the page.');
      message.lang = 'en';
      message.dir = 'ltr';
      const target = ready ? $('note') : $('reference');
      target.replaceChildren(message);
      fit();
    }
    return;
  }
  if (request !== requestNumber || mode) return;
  $('home').removeAttribute('aria-busy');
  $('aboutLink').disabled = false;
  lang = next;
  if (userSelection) persist();
  renderHome();
}
const savedLanguage = saved?.language;
const preferred = (navigator.language || 'en').split('-')[0];
lang = validLang(savedLanguage) ? savedLanguage : validLang(preferred) ? preferred : 'en';
installAboutScroll();
installDialogPages($('readingDialog'), $('readingDone'));
document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => setLanguage(b.dataset.lang));
$('brand').onclick = exit;
$('shareMeditation').onclick = async () => {
  if (!['connect', 'disconnect'].includes(mode) || index !== steps.length - 1 || !activeReading) return;
  const r = activeReading, copy = SHARE_COPY[lang], button = $('shareMeditation');
  const notices = [r.calendarDecision, r.planNotice?.message, r.documentaryNote,
    ...(r.sourceMarkers || []), ...(r.omittedPositions?.length ? [I().omitted + ': ' + r.omittedPositions.join(', ')] : []),
    ...(r.requiresStructuredPresentation ? [I().gap] : []),
    ...r.readingParts.flatMap(p => [p.provenanceLabel, ...(p.notices || [])])].filter(Boolean);
  const text = meditationText({ date: fmt(r.date),
    steps, reading: r.reading, reference: formatReference(r), notices: [...new Set(notices)], lang });
  button.disabled = true;
  try {
    const result = await shareMeditation(navigator, text);
    if (activeReading === r) $('shareStatus').textContent = result === 'copied' ? copy[1] : result === 'failed' ? copy[2] : '';
  } finally { button.disabled = false; }
};
$('next').onclick = () => {
  if (!mode || $('next').disabled) return;
  if (steps[index]?.reading && readingEnd < readingText().length) {
    readingOffset = readingEnd;
    fit(false);
    $('step').focus({
      preventScroll: true
    });
    return;
  }
  if (index < steps.length - 1) {
    if (index === 0) paint(mode);
    index++;
    renderStep();
  } else exit();
};
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => start(b.dataset.mode, today, effectiveTrack()));
$('readingDone').onclick = () => $('readingDialog').close();
window.addEventListener('popstate', () => {
  if (mode) home();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && mode && !document.querySelector('dialog[open]')) exit();
});
let resizeFrame = null;
const queueFit = () => {
  if (resizeFrame !== null) return;
  resizeFrame = requestAnimationFrame(() => {
    resizeFrame = null;
    if (panelAnimations.length) {
      clearPanelAnimations();
      $('home').hidden = !!mode;
      $('session').hidden = !mode;
    }
    fit();
    if (!$('app').classList.contains('overflow-ok') && (!window.visualViewport || Math.abs(window.visualViewport.scale - 1) < .01)) window.scrollTo(0, 0);
  });
};
window.addEventListener('resize', queueFit);
window.visualViewport?.addEventListener('resize', queueFit);
document.fonts?.ready.then(queueFit);
document.fonts?.addEventListener('loadingdone', queueFit);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !mode && isLoaded(lang) && !$('home').hasAttribute('aria-busy')) renderHome();
});
setInterval(() => {
  if (!mode && isLoaded(lang) && !$('home').hasAttribute('aria-busy') && localISO() !== today) renderHome();
}, 30000);
setLanguage(lang, false);
