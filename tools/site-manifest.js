// Print the proposed inventory for review. Never update a baseline automatically.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { filesUnder } from './integrity.js';

const manifest = {};
for (const path of filesUnder('dist')) {
  const relative = path.slice('dist/'.length);
  manifest[relative] = createHash('sha256').update(readFileSync(path)).digest('hex');
}
console.log(JSON.stringify(manifest, null, 2));
