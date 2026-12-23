import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const site = 'https://365hoy.com/';
const projectCredit = text => text.match(/365hoy Project\s+\(([^()\s]+)\)/)?.[1];

function sourceUrls(section) {
  return Array.from(section.matchAll(/https?:\/\/[^\s)]+/g), match => new URL(match[0]));
}

test('project credits use the canonical domain and retain independent sources', () => {
  assert.equal(JSON.parse(read('package.json')).homepage, site);
  const links = [...read('README.md').matchAll(/\[365hoy\.com\]\(([^)\s]+)\)/g)];
  assert.ok(links.length > 0);
  for (const [, target] of links) assert.equal(target, site);

  const guide = read('dist/rights/ATTRIBUTION.txt');
  const sections = guide.split(/^\d+\. /m);
  assert.equal(sections.length, 6);
  for (const section of sections.slice(1, 4)) {
    const example = section.match(/"([^"]+)"/)?.[1];
    assert.ok(example);
    assert.equal(projectCredit(example), site);
  }
  const horner = 'https://arc.dbs.org/data/scripture/COPNNT/index.html';
  assert.ok(sourceUrls(sections[3]).some(url => url.href === horner));

  const independent = sourceUrls(sections[4]);
  assert.ok(independent.length > 0);
  for (const url of independent) assert.notEqual(url.hostname, new URL(site).hostname);

  for (const file of ['NOTICES-AND-TERMS.txt', 'edition-rights/cop.txt']) {
    assert.equal(projectCredit(read('dist/rights/' + file)), site);
  }
});
