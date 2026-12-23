import { verifySnapshot } from './integrity.js';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { join } from 'node:path';

function manifest(folder) {
  const files = readdirSync(folder, { recursive: true }).sort();
  const result = {};
  for (const file of files) {
    const path = join(folder, file);
    if (!statSync(path).isFile()) continue;
    result[file.replaceAll('\\', '/')] = createHash('sha256').update(readFileSync(path)).digest('hex');
    if (file.endsWith('.js')) execFileSync(process.execPath, ['--check', path]);
  }
  return result;
}
verifySnapshot('dist', 'tests/site-hashes.json');
const before = manifest('dist');
execFileSync(process.execPath, ['tools/build.js']);
const after = manifest('dist');
assert.deepEqual(before, after);
assert.deepEqual(manifest('data'), JSON.parse(readFileSync('tests/data-hashes.json', 'utf8')));
const html = readFileSync('dist/index.html', 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
assert.equal(ids.length, new Set(ids).size);
const controllers = ['app', 'about'].map(name => readFileSync('src/' + name + '.js', 'utf8')).join('\n');
for (const [, id] of controllers.matchAll(/\$\('([^']+)'\)/g)) {
  assert(ids.includes(id), 'Missing element ' + id);
}
const canonical = '<link rel="canonical" href="https://365hoy.com/">';
assert.equal(html.match(/rel="canonical"/g)?.length, 1);
assert(html.includes(canonical));
assert(html.includes('<meta property="og:url" content="https://365hoy.com/">'));
const localHtml = html.replace(canonical, '');
for (const [, path] of localHtml.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (!path.startsWith('data:')) assert(after[path.replace(/^\.\//, '')], path);
}
for (const language of ['es','en','ar','zh','ru','he','cop','syc']) {
  const summary = readFileSync('dist/rights/edition-rights/' + language + '.txt', 'utf8');
  if (language !== 'cop') assert(summary.includes(after['rights/notices/' + language + '.txt']));
}
assert(!html.includes('noindex'));
assert(!Object.keys(after).some(path => /(?:\.git|\.env|\.zip$|\.map$|LEGAL-ACCEPTANCE|preview\.html)/i.test(path)));
console.log('Verified deterministic build, data hashes, notices and static assets.', Object.keys(after).length, 'files.');
