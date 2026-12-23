import test from 'node:test';
import assert from 'node:assert/strict';
import { renderCredits, renderProjectDescription, renderPrivacyNotice } from '../dist/about.js';
import { LANGUAGES } from '../dist/reader.js';

// Exercise the content tree without simulating layout or browser events.
class Element {
  children = [];
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  flatten() { return [this, ...this.children.flatMap(child => child.flatten())]; }
}

test('credits include each edition, provenance download and separate Horner terms', t => {
  const elements = new Map();
  globalThis.document = {
    querySelector: selector => selector === 'link[rel="canonical"]'
      ? { href: 'https://365hoy.com/' }
      : { content: 'example/365hoy' },
    createElement: () => new Element(),
    createTextNode: textContent => Object.assign(new Element(), { textContent }),
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, new Element());
      return elements.get(id);
    }
  };
  t.after(() => { delete globalThis.document; });
  for (const language of LANGUAGES) {
    renderProjectDescription(language);
    const [website, link] = elements.get('projectDescription').flatten().filter(node => node.href);
    assert.equal(website.href, 'https://365hoy.com/');
    assert.equal(website.dir, 'ltr');
    assert.equal(link.href, 'https://github.com/example/365hoy');
    assert(link.textContent.trim());
    renderCredits(language);
    const credit = elements.get('aboutLicense').flatten().find(node => node.href === website.href);
    assert.equal(credit.textContent, '365hoy.com');
    assert.equal(credit.rel, 'noopener noreferrer');
    const entries = elements.get('aboutCredits').children.slice(1);
    assert.equal(entries.length, 8);
    entries.forEach((entry, index) => {
      const links = entry.flatten().filter(node => node.href);
      assert.equal(links.at(-1).href, 'rights/edition-rights/' + LANGUAGES[index] + '.txt');
      assert(links.every(link => link.textContent?.trim()));
      for (const link of links.slice(0, -1)) {
        assert.equal(new URL(link.href).protocol, 'https:');
        assert.equal(link.rel, 'noopener noreferrer');
      }
      if (LANGUAGES[index] === 'cop') {
        assert.match(links[0].textContent, /Horner/);
        assert.equal(links[2].href, 'https://creativecommons.org/licenses/by/4.0/');
      }
    });
  }
});

test('About renders the privacy notice in the selected language without retaining prior text', async t => {
  const { PRIVACY_NOTICE } = await import('../dist/interface.js');
  const title = new Element();
  const body = new Element();
  globalThis.document = {
    createElement: () => new Element(),
    getElementById: id => ({ privacyTitle: title, privacyDescription: body })[id]
  };
  t.after(() => { delete globalThis.document; });
  const headings = new Set();
  for (const lang of LANGUAGES) {
    renderPrivacyNotice(lang);
    headings.add(title.textContent);
    const paragraphs = body.children.map(child => child.textContent);
    assert.deepEqual(paragraphs, PRIVACY_NOTICE[lang].paragraphs);
    assert.equal(paragraphs.length, 4);
    assert(paragraphs.every(text => text.trim() && !/GitHub|Cloudflare/i.test(text)));
  }
  assert.equal(headings.size, LANGUAGES.length);
});
