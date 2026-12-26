# Quality checks

## Automated checks

Run `npm run check` to repeat the following suite against the included snapshot.

| Check | Coverage |
| --- | --- |
| Schedule | 238,522 available and 4,730 unavailable selections across nine profiles |
| Sessions | Both seven-step paths across 3,669 context variants in eight languages |
| Editorial inventory | 1,233 records per language |
| Dates | 240 display cases, boundary dates, invalid inputs and leap years |
| Credits | Eight interface languages, edition links, notice paths and distinct Horner terms |
| Build | Two matching file manifests, JS syntax, element IDs, static references, data and notice hashes |

The exported variants preserve profile-specific differences for shared contexts.
An unavailable day is an expected outcome. The tests verify file integrity and
application behaviour. Translation quality, permissions for reuse, accessibility
and alignment with local liturgical practice require separate review.

## Browser and hosting checks

Chrome automation is configured in the Check workflow. To run it locally with
Chrome, Bash, curl and Python 3 installed, run the following after the core suite.

```sh
npm ci --ignore-scripts --no-audit --no-fund
bash tools/browser-check.sh
```

The test serves the build at /365hoy/, fixes the browser date to 2027-01-01
and checks language selection, direction, credit count and entry into both
readings at 812 × 315. A passing run still needs human review.

- Check Safari, Firefox and Chromium at 320 × 568, 812 × 315 and desktop.
  Rotate during a long reading. Verify that the logo stays at the side on
  short screens and that the last line remains reachable.
- Test keyboard navigation, focus return, a screen reader, 200% zoom,
  reduced motion and forced colors. Inspect Coptic marks and right-to-left flow.
- Finish both paths with timed and free advancement. Check back navigation,
  interrupted downloads, rapid changes, denied storage and local midnight.
- Try an unavailable day and the independent itinerary. Confirm the saved
  liturgical preference is unchanged. Check every source link and download.
- Test the approved Pages deployment separately. Record failures with browser,
  viewport, language, date and profile.

## Security regression checks

The suite verifies settings opt-in and deletion with a storage test double.
It also tests denied storage, malformed records and embedded startup in an
isolated JavaScript context. Chrome exercises persistence across reloads
and an embedded page fixture. Inspect browser and deployment results in
GitHub Actions. Local Node tests cannot validate hosted response headers.

The Pages tests check the allowed repository identifier format, the generated
About link and the exact HTML metadata change. The static checks cover
credential patterns, workflow pins, document policy and script APIs.
For intentional content changes follow the [inventory review process](../CONTRIBUTING.md).
