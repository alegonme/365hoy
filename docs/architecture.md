# Reader architecture

## From a date to a session

1. `src/app.js` reads local preferences, selects a supported language and
   requests one edition. A newer selection supersedes pending requests.
   Unsupported browser locales default to English. A failed download leaves
   the selection available for retry. Never substitute a different Bible.
2. `src/reader.js` uses the local Gregorian date as a day key. UTC arithmetic
   avoids changes in day length. Calendar arrays start on 2027-01-01.
   The independent profile projects month and day onto 2027 or leap year 2028.
3. Each integer in `data/calendar.json` indexes `data/contexts.json`.
   Zero is valid. Letters A through E indicate unavailable days. An absent
   index lies outside coverage. Neither case supplies a liturgical reading.
4. A context selects a record and a reading in the language file. Reading
   parts preserve order, gaps and notices. A focus identifies the verses
   addressed by a meditation without shortening the reading.
5. `src/session.js` assembles seven steps for each path. The controller handles
   navigation, timers, pagination, dialogs and layout. `src/wake-lock.js`
   manages optional screen wake locks. `src/dates.js` formats dates independently
   of selection. `src/about.js` renders source credits and licenses. Styling lives in `public/main.css`.

## Source boundaries

The JSON snapshot is the source of truth for this reader. The build does
not regenerate calendars from liturgical rules or transcribe facsimiles.
Updates require a reviewed snapshot or a documented data change. Keep the
calendar, contexts and all language files consistent. Preserve the order of
profiles used by interface labels. Horner is the only Coptic biblical source.
The Syriac text comes exclusively from the Peshitta.

Shared labels live in `data/interface.json`. Language-specific formatting
and some labels also live beside their usage in the date and UI modules.
Keep documentation, comments and identifiers in English. Preserve localized
strings, proper names and original license notices.

`tools/build.js` copies public assets, source modules and licenses into
`dist/`. It serializes JSON into ES modules using relative paths. Each
edition loads on first selection and stays in memory for that page visit.
Serve the directory as a unit. Mixing builds can break indexed references.

## Startup and preferences

The document is hidden until the top-level check in `src/bootstrap.js` succeeds.
`src/preferences.js` owns the storage schema and handles blocked storage.
`src/app.js` validates the selected values against the supported lists. Only
an explicit opt-in enables writes. Clearing removes the reader's own keys.
A storage change from another tab stops automatic writes in the current tab.
See [privacy and security](../SECURITY.md) for user-visible behavior.
