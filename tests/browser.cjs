const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

async function checkSharing(browser, origin) {
  const page = await browser.newPage({
    locale: 'es-ES', timezoneId: 'UTC', reducedMotion: 'reduce',
    viewport: { width: 360, height: 640 }
  });
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.setFixedTime(new Date('2027-05-05T12:00:00Z'));
  await page.goto(origin + '/365hoy/');
  await page.click('#aboutLink');
  await page.check('#freeAdvance');
  await page.selectOption('#litCalendar', 'anglican');
  await page.click('#aboutDone');
  const button = page.locator('#shareMeditation');
  for (const mode of ['connect', 'disconnect']) {
    await page.evaluate(() => {
      window.sent = [];
      window.copies = [];
      Object.defineProperty(navigator, 'share', {
        configurable: true, value: async ({ text }) => { window.sent.push(text); }
      });
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true, value: { writeText: async text => { window.copies.push(text); } }
      });
    });
    assert(await button.isHidden());
    await page.click('[data-mode="' + mode + '"]');
    const date = await page.textContent('#date');
    const seen = new Set();
    const last = mode === 'connect' ? 'Comienza' : 'Descansa';
    for (let i = 0; i < 80; i++) {
      const label = await page.textContent('#step h1');
      seen.add(label);
      if (label === last) break;
      assert(await button.isHidden());
      await page.click('#next');
    }
    assert.equal(seen.size, 7);
    assert(await button.isVisible());
    const box = await button.boundingBox();
    assert(box.x >= -1 && box.x + box.width <= page.viewportSize().width + 1);
    assert(box.height >= 44);
    await button.click();
    const [text] = await page.evaluate(() => window.sent);
    assert(text.startsWith(date + '\n\nHAZ SILENCIO\n'));
    assert(text.includes('\n\n' + last.toUpperCase() + '\n'));
    assert.doesNotMatch(text, /BCP 1979|BCPonline|certificación normativa/);
    assert.equal(text.split('\n\n-----\n\n')[1],
      '365hoy Project — https://365hoy.com/\nMás información: https://365hoy.com/rights/NOTICES-AND-TERMS.txt');
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'share', {
        configurable: true, value: async () => { throw new DOMException('Cancel', 'AbortError'); }
      });
    });
    await button.click();
    assert.deepEqual(await page.evaluate(() => window.copies), []);
    assert.equal(await page.textContent('#step h1'), last);
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'share', { value: undefined });
    });
    await button.click();
    assert.deepEqual(await page.evaluate(() => window.copies), [text]);
    assert.equal(await page.textContent('#shareStatus'), 'Meditación copiada.');
    assert.equal(await page.textContent('#step h1'), last);
    await page.click('#next');
    await page.waitForSelector('#home');
    assert(await button.isHidden());
  }
  assert.deepEqual(errors, []);
  await page.close();
}

async function run() {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({
      locale: 'es-ES',
      timezoneId: 'UTC',
      viewport: { width: 812, height: 315 },
      reducedMotion: 'reduce'
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('response', response => {
      if (response.status() >= 400) errors.push(response.url());
    });
    page.setDefaultTimeout(10000);
    await page.clock.setFixedTime(new Date('2027-01-01T12:00:00Z'));
    const origin = 'http://127.0.0.1:8000';
    page.on('request', request => {
      if (new URL(request.url()).origin !== origin) errors.push(request.url());
    });
    await page.goto(origin + '/365hoy/');
    await page.waitForSelector('[data-lang="es"][aria-pressed="true"]');
    for (const language of ['zh', 'ar', 'ru', 'he', 'syc', 'cop', 'en', 'es']) {
      const selector = '[data-lang="' + language + '"]';
      await page.click(selector);
      await page.waitForSelector(selector + '[aria-pressed="true"]');
      const rtl = ['ar', 'he', 'syc'].includes(language);
      assert.equal(await page.getAttribute('html', 'dir'), rtl ? 'rtl' : 'ltr');
      assert.equal(await page.locator('.edition-credit').count(), 8);
      assert.equal(await page.textContent('h1'), await page.title());
      assert((await page.getAttribute('#brand', 'aria-label')).startsWith('365 hoy'));
      assert((await page.textContent('#date')).trim());
      await page.click('#aboutLink');
      await page.click('#privacyTitle');
      await page.waitForSelector('#privacyDescription p');
      assert.equal(await page.locator('#privacyDescription p').count(), 4);
      await page.click('#aboutDone');
    }
    await page.click('#aboutLink');
    const key = '365hoy.preferences.v1';
    const stored = () => page.evaluate(name => localStorage.getItem(name), key);
    await page.check('#freeAdvance');
    assert.equal(await stored(), null);
    await page.check('#remember');
    assert.equal(JSON.parse(await stored()).free, true);
    await page.reload();
    await page.click('#aboutLink');
    assert(await page.isChecked('#freeAdvance'));
    assert(await page.isChecked('#remember'));
    await page.click('#forget');
    assert.equal(await stored(), null);
    assert(!(await page.isChecked('#remember')));
    assert(await page.isChecked('#freeAdvance'));
    await page.click('#aboutDone');
    for (const mode of ['connect', 'disconnect']) {
      await page.click('[data-mode="' + mode + '"]');
      await page.waitForSelector('#session');
      assert.equal(await page.locator('.identity').evaluate(
        element => getComputedStyle(element).flexDirection
      ), 'row');
      assert((await page.locator('#brand').boundingBox()).x < 100);
      await page.click('#next');
      await page.waitForSelector('#step .scripture');
      await page.click('#brand');
      await page.waitForSelector('#home');
    }
    await page.reload();
    await page.click('#aboutLink');
    assert(!(await page.isChecked('#freeAdvance')));
    assert.equal(await stored(), null);
    const wrapper = await browser.newPage();
    await wrapper.goto(origin + '/frame-test.html');
    const frame = wrapper.frames().find(item => item !== wrapper.mainFrame());
    assert(frame && await frame.locator('body').isHidden());
    assert.equal(await frame.locator('#aboutLink').isDisabled(), true);
    assert.deepEqual(errors, []);

    await checkSharing(browser, origin);

    // Isolate deliberate network failures from the clean session checks.
    const recovery = await browser.newPage({ locale: 'en', timezoneId: 'UTC' });
    recovery.setDefaultTimeout(10000);
    await recovery.clock.setFixedTime(new Date('2027-01-01T12:00:00Z'));
    await recovery.route('**/editions/cop.js', route => route.abort());
    await recovery.goto(origin + '/365hoy/');
    await recovery.waitForSelector('[data-lang="en"][aria-pressed="true"]');
    await recovery.click('[data-lang="cop"]');
    await recovery.waitForSelector('#note [lang="en"]');
    assert(await recovery.isEnabled('#aboutLink'));
    assert(await recovery.isEnabled('[data-mode="connect"]'));
    assert.equal(await recovery.getAttribute('[data-lang="en"]', 'aria-pressed'), 'true');
    assert.equal(await recovery.evaluate(() => localStorage.length), 0);
    await recovery.click('[data-lang="es"]');
    await recovery.waitForSelector('[data-lang="es"][aria-pressed="true"]');
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
