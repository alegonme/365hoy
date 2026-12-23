import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

export function filesUnder(folder, ignore = []) {
  const files = [];
  function visit(path) {
    const stat = lstatSync(path);
    assert(!stat.isSymbolicLink(), 'Unexpected symbolic link: ' + path);
    if (stat.isFile()) files.push(path.replaceAll('\\', '/'));
    else {
      assert(stat.isDirectory(), 'Unexpected file type: ' + path);
      for (const entry of readdirSync(path)) {
        if (path === '.' && ignore.includes(entry)) continue;
        visit(join(path, entry));
      }
    }
  }
  visit(folder);
  return files.sort();
}

export function verifySnapshot(folder, baseline) {
  const expected = JSON.parse(readFileSync(baseline, 'utf8'));
  const files = filesUnder(folder);
  const relative = path => path.slice(folder.length + 1);
  assert.deepEqual(files.map(relative), Object.keys(expected).sort(), 'Unexpected inventory: ' + folder);
  for (const path of files) {
    const digest = createHash('sha256').update(readFileSync(path)).digest('hex');
    assert.equal(digest, expected[relative(path)], 'Unreviewed change: ' + path);
  }
}
