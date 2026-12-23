# 365hoy

[365hoy.com](https://365hoy.com/) · Daily Gospel and meditation

Begin and end the day with the Gospel. **Connect** guides a morning meditation.
**Disconnect** offers an evening reflection on the same passage. Each session
includes silence, reading, reflection and prayer. Follow the suggested pauses
or choose your own pace in **About**.

365hoy is an independent project. It works in Spanish, English, Simplified
Chinese, Arabic, Russian, Hebrew, Classical Syriac and Bohairic Coptic.

## Privacy by design

365hoy is a personal space for silence, reading and prayer.

You don’t need an account. We use no analytics tools, tracking cookies, advertising or profiling.

Your preferences are saved only on your device and only if you choose to save them. You can delete them at any time.

We do not record which Gospel passage you read, which liturgical tradition you choose or how long you spend in prayer.

## Choosing a reading

Choose one of eight liturgical calendars or the independent 365hoy selection.
The liturgical calendars cover 2027–2100 and may differ from local practice.
If a reading is unavailable, you can use the independent selection for that
day without changing your preference. Changing the calendar used to display
the date keeps the same reading.

Each language uses one biblical edition. The Coptic Gospels were digitised
from George Horner’s 1898 Bohairic edition. The Syriac readings use the Peshitta.
The interface and meditations were prepared with AI assistance. They have
not received independent specialist review. No AI service runs during a session.

## Run locally

Use Node.js 22 or later with npm and a local HTTP server. The build and core
tests use only Node built-ins. From the repository root, run the following
commands with Python 3 installed.

```sh
npm run check
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

On Windows, use `py` in place of `python3`. Open [the local reader](http://127.0.0.1:8000/).
The browser loads ES modules over HTTP. After editing the source, run
`npm run build` and refresh the page. Each build replaces `dist/`.

## Deploy to GitHub Pages

One repository holds the application, data, tests and deployment workflow.
Pushes and pull requests run **Check**. To publish, select **GitHub Actions**
in **Settings → Pages**. Follow the [custom domain setup](docs/release.md#custom-domain)
for `365hoy.com`, then run **Publish Pages** on `main` from **Actions**.
The workflow tests the revision, builds the site and publishes only `dist/`.
The deployed reader links back to the repository automatically.

Read the [release guide](docs/release.md) for first-time setup and rollback.

## Contribute

- [Architecture and data model](docs/architecture.md)
- [Quality checks and browser tests](docs/qa.md)
- [Contribution guide](CONTRIBUTING.md)
- [Security and privacy](SECURITY.md)

## Credits and reuse

| Material | Terms |
| --- | --- |
| Original software | [MIT](LICENSE) |
| Original meditations and other original editorial contributions | [CC BY 4.0](LICENSE-CONTENT) to the extent the project holds the rights |
| Horner digitisation | [CC BY 4.0 for licensable original contributions](public/rights/edition-rights/cop.txt). Public-domain material remains unrestricted |
| Bible editions, calendar sources and fonts | [Individual notices and terms](public/rights/NOTICES-AND-TERMS.txt) |
| 365hoy name, logo and visual identity | Applicable rights reserved. The licences grant no trademark rights |

Suggested credit for an unchanged original meditation

> “Meditation for [date]” by 365hoy Project · [365hoy.com](https://365hoy.com/) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · Unchanged

Identify the session and reading where relevant. Describe any changes to adapted
work. Credit the Bible edition separately.

See the [attribution guide](public/rights/ATTRIBUTION.txt) for examples.
