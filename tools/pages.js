// The verified build is portable. Bind it to the deploying repository only here.
import { readFileSync, writeFileSync } from 'node:fs';
import { verifySnapshot } from './integrity.js';

const repository = process.env.GITHUB_REPOSITORY;
if (!repository || !/^[a-zA-Z0-9-]+\/[a-zA-Z0-9_.-]+$/.test(repository) ||
    /^\.{1,2}$/.test(repository.split('/')[1])) {
  throw new Error('Expected GITHUB_REPOSITORY in owner/name format');
}
verifySnapshot('dist', 'tests/site-hashes.json');
const path = 'dist/index.html';
const original = readFileSync(path, 'utf8');
const meta = '<meta name="github-repository" content="' + repository + '">';
const anchor = '<meta charset="utf-8">';
if (!original.includes(anchor) || original.includes('name="github-repository"')) {
  throw new Error('Unexpected document metadata');
}
writeFileSync(path, original.replace(anchor, anchor + '\n    ' + meta));
