import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { resolve, join } from 'node:path';

test('Pages binds only the repository metadata after verifying the build', t => {
  const cwd = mkdtempSync(resolve('.pages-test-'));
  t.after(() => rmSync(cwd, { force: true, recursive: true }));
  for (const item of ['dist', 'tests/site-hashes.json']) {
    cpSync(item, join(cwd, item), { recursive: true });
  }
  const prepare = repository => execFileSync(process.execPath, [resolve('tools/pages.js')], {
    cwd, env: { ...process.env, GITHUB_REPOSITORY: repository }, stdio: 'pipe'
  });
  const html = () => readFileSync(join(cwd, 'dist/index.html'), 'utf8');
  const original = html();
  assert(!original.includes('github-repository'));
  for (const name of ['', 'a/..', 'a/b/c', 'a/b"']) assert.throws(() => prepare(name));
  prepare('example/365hoy');
  const tag = '\n    <meta name="github-repository" content="example/365hoy">';
  assert(html().includes(tag));
  assert.equal(html().replace(tag, ''), original);
  assert.throws(() => prepare('example/other'));
});
