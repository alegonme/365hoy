// Fast regression checks. Rules are intentionally narrow and complement code review.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { filesUnder, verifySnapshot } from './integrity.js';

const read = file => readFileSync(file, 'utf8');
const credential = /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{70,}|(?:AKIA|ASIA)[A-Z0-9]{16}|sk-proj-[A-Za-z0-9_-]{30,}/;
const unsafeScript = /\b(?:innerHTML|outerHTML|insertAdjacentHTML|eval|Function|XMLHttpRequest|WebSocket|sendBeacon|fetch)\b|document\.write/;
const forbiddenFile = /(^|\/)(?:\.env(?:\.|$)|\.npmrc$|id_rsa$)|\.(?:pem|p12|pfx|key|zip|map)$/i;

for (const path of filesUnder('.', ['.git', 'node_modules', 'dist'])) {
  assert(!forbiddenFile.test(path), 'Private or generated file: ' + path);
  const source = read(path);
  // Report names only. Never copy a suspected credential into CI logs.
  assert(!credential.test(source), 'Possible credential in ' + path);
  if (path.startsWith('src/')) assert(!unsafeScript.test(source), 'Review script API in ' + path);
  if (path.startsWith('.github/workflows/')) {
    assert(!source.includes('pull_request_target'), 'Privileged trigger in ' + path);
    for (const [, action] of source.matchAll(/uses:\s*([^\s]+)/g)) {
      assert(action === './.github/workflows/check.yml' ||
        /^actions\/[a-z-]+@[0-9a-f]{40}$/.test(action), 'Unpinned action in ' + path);
    }
  }
}

const html = read('public/index.html');
const policy = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
assert(policy);
const rules = policy.split(';').map(rule => rule.trim());
for (const rule of ['default-src', 'base-uri', 'connect-src', 'object-src', 'frame-src',
  'form-action', 'worker-src', 'media-src', 'manifest-src']) {
  assert(rules.includes(rule + " 'none'"), 'Review CSP directive ' + rule);
}
assert(rules.includes("script-src 'self'") && rules.includes("style-src 'self'"));
assert(!/unsafe-inline|unsafe-eval|\son\w+\s*=|<iframe\b/i.test(html));
assert(html.includes('<body hidden>') && html.includes('src="./bootstrap.js"'));
assert(html.includes('name="referrer" content="no-referrer"'));
assert.equal((html.match(/<script\b/g) || []).length, 1);
const check = read('.github/workflows/check.yml');
assert(!/\bwrite\b|secrets\./.test(check));
assert(check.includes('persist-credentials: false'));
assert(check.includes('npm ci --ignore-scripts'));
// The deployment credential belongs exclusively to the final, isolated job.
const pages = read('.github/workflows/pages.yml');
assert(pages.includes('on: workflow_dispatch'));
assert(pages.includes("if: github.ref == 'refs/heads/main'"));
const [build, deploy, extra] = pages.split('\n  deploy:\n');
assert(deploy && !extra);
assert(!/\bwrite\b|secrets\./.test(build));
assert(build.includes('persist-credentials: false'));
assert(build.includes('needs: check'));
assert(deploy.includes('needs: build'));
assert(deploy.includes('pages: write') && deploy.includes('id-token: write'));
assert(!/checkout@|run:|secrets\.|contents: write/.test(deploy));
assert.deepEqual([...deploy.matchAll(/uses:\s*([^@\s]+)/g)].map(match => match[1]), ['actions/deploy-pages']);
const lock = JSON.parse(read('package-lock.json'));
const pkg = JSON.parse(read('package.json'));
assert.equal(pkg.private, true);
assert(!pkg.dependencies);
assert.deepEqual(lock.packages[''].devDependencies, pkg.devDependencies);
for (const [name, entry] of Object.entries(lock.packages)) {
  if (!name) continue;
  assert(entry.dev && entry.resolved.startsWith('https://registry.npmjs.org/'));
  assert(/^sha512-[A-Za-z0-9+/]{86}==$/.test(entry.integrity));
}
verifySnapshot('data', 'tests/data-hashes.json');
console.log('Source, credential patterns, browser policy, workflows and data verified.');
