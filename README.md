# OTZ Website

The official website and trilingual documentation for [OTZ](https://github.com/bitebait/otz), built with Astro and Starlight. English, Spanish, and Brazilian Portuguese pages start at `/en/`, `/es/`, and `/pt-br/`.

## Local development

Requires Node.js 24 (see `.nvmrc`) and pnpm 12.

```sh
pnpm install --frozen-lockfile
pnpm validate
pnpm test
pnpm build
pnpm preview --host 127.0.0.1
```

For live reload during development, run `pnpm dev --host 127.0.0.1`.

- `pnpm validate` checks the server directory entries (`src/data/servers/*.json`) and data schemas.
- `pnpm test` runs the automated test suite for server validation and the submission endpoint.
- `pnpm build` runs validation and builds the static site into `dist/`.

## Synchronizing engine documentation and releases

Use `scripts/sync-docs.mjs` against a local OTZ engine checkout at a specific release tag or commit to synchronize Markdown guides, brand assets, and changelog version checks:

```sh
OTZ_ENGINE_REPO=../otz OTZ_ENGINE_REF=TAG_OR_COMMIT node scripts/sync-docs.mjs
OTZ_ENGINE_REPO=../otz OTZ_ENGINE_REF=TAG_OR_COMMIT node scripts/sync-docs.mjs --check
```

When a guide has no translation for a locale, that route serves the English guide with a canonical link to the English page. Outdated translations display a notice linking to the English guide.

## Community server listings

Server administrators can submit a listing through `/en/servers/submit/`, `/es/servers/submit/`, or `/pt-br/servers/submit/`, which opens a moderated pull request automatically.

For manual pull requests, copy `src/data/_templates/server-template.json` into `src/data/servers/<slug>.json`, fill in the public server fields, and run `pnpm validate` before opening a pull request. Directory filters can be shared through the page URL.

## Deployment

Host your own static copy with Node.js 24 and pnpm 12:

```sh
pnpm install --frozen-lockfile
pnpm build
```

`pnpm build` writes the site to `dist/`. Set `SITE_URL` when the public address is not `https://otzengine.dev`.

Optional automatic server submissions use anti-bot verification (Turnstile) and a least-privilege repository token, configured as secrets in the hosting environment.

## Security

Report vulnerabilities privately. See [SECURITY.md](./SECURITY.md).

## License

This repository is licensed under the GNU General Public License v3.0 or later (`GPL-3.0-or-later`). See [LICENSE](./LICENSE). Font licenses are included in `public/fonts/`.
