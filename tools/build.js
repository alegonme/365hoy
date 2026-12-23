import { filesUnder, verifySnapshot } from './integrity.js';
import { readFileSync, writeFileSync, cpSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = join(root, 'dist');
const read = name => JSON.parse(readFileSync(join(root, 'data', name + '.json'), 'utf8'));
const write = (name, code) => writeFileSync(join(output, name + '.js'), code + '\n');

verifySnapshot(join(root, 'data'), join(root, 'tests/data-hashes.json'));
// Refuse symlinks before the copy step can follow a path outside the site.
for (const item of ['public', 'src', 'LICENSE', 'LICENSE-CONTENT']) filesUnder(join(root, item));
rmSync(output, { recursive: true, force: true });
mkdirSync(join(output, 'editions'), { recursive: true });
for (const item of ['public', 'src']) cpSync(join(root, item), output, { recursive: true });
for (const name of ['LICENSE', 'LICENSE-CONTENT']) cpSync(join(root, name), join(output, name));
const labels = read('interface');
write('interface', Object.entries(labels).map(([name, value]) => {
  if (!/^[A-Z_]+$/.test(name)) throw new Error('Invalid interface key');
  return `export const ${name} = ${JSON.stringify(value)};`;
}).join('\n'));
for (const name of ['calendar', 'contexts']) write(name, 'export default ' + JSON.stringify(read(name)) + ';');
for (const language of Object.keys(labels.UI)) {
  if (!/^[a-z]{2,3}$/.test(language)) throw new Error('Invalid language');
  write('editions/' + language, 'export default ' + JSON.stringify(read(language)) + ';');
}
