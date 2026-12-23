# Contributing

Use issues for bug reports and pull requests for changes. Write issues, changes,
comments and documentation in English. Preserve each translation in its own
language. Prefer small functions, descriptive names and tests for observable
behavior. Match the surrounding two-space indentation.

1. Reproduce the problem with a date, profile, language and viewport.
2. Add a regression test. Update source files only. Keep generated output,
   recovery archives and editorial working notes out of version control.
3. For data changes, compare the affected readings, focus and both meditations
   against the reviewed source. Document intentional differences. Update only
   the corresponding SHA-256 values in `tests/data-hashes.json` after review.
   For example, run `sha256sum data/en.json` on Linux.
4. Run `npm run check` and the relevant [browser checks](docs/qa.md).
   Review the staged diff and record any checks you could not run.

Use text nodes for content. Preserve source notices and directionality.
Check license scope before adding any third-party resource.

## Reviewing a changed site inventory

After reviewing intentional data changes and updating only their input hashes,
run `npm run build` and `node tools/site-manifest.js`. Compare the displayed
manifest with `tests/site-hashes.json`. Inspect the cause of each change.
Update only reviewed entries, including new or removed paths. Never replace
the inventory solely to silence a failing check. Run `npm run check` again.
Keep both hashes and content in the same review. The build should never import
private source archives or generate the baseline on its own.
