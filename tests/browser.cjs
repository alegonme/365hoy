const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');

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
