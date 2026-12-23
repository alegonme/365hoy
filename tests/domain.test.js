import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(path, 'utf8');
const site = 'https://365hoy.com/';

test('project credits use the canonical domain and retain independent sources', () => {
  assert.equal(JSON.parse(read('package.json')).homepage, site);
  assert(read('README.md').includes(site));
  const guide = read('dist/rights/ATTRIBUTION.txt');
  const sections = guide.split(/^\d+\. /m);
  assert.equal(sections.length, 6);
  for (const section of sections.slice(1, 4)) {
    const example = section.match(/"([^"]+)"/)?.[1];
    assert(example?.includes(site));
    assert(example.includes('365hoy Project'));
  }
  assert(sections[3].includes('https://arc.dbs.org/data/scripture/COPNNT/index.html'));
  assert(!sections[4].includes(site));
  for (const file of ['NOTICES-AND-TERMS.txt', 'edition-rights/cop.txt']) {
    assert(read('dist/rights/' + file).includes('365hoy Project (' + site + ')'));
  }
});
