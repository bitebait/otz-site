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

## Cloudflare Pages deployment

Configure Cloudflare Pages with Node.js 24:

- **Install command:** `pnpm install --frozen-lockfile`
- **Build command:** `pnpm build`
- **Build output directory:** `dist`

The build generates sitemaps, `robots.txt`, social preview metadata, and Cloudflare security headers with inline script hashes. Set `SITE_URL` if the canonical production URL changes.

### Environment variables

The site builds as static files (`output: 'static'`) with an isolated Cloudflare Pages Function at `functions/api/submit-server.ts` for automated server listing pull requests. Configure these variables in Cloudflare Pages (never commit secrets to the repository):

| Variable | Type | Default | Purpose |
| --- | --- | --- | --- |
| `PUBLIC_TURNSTILE_SITE_KEY` | Public build variable | *(unset)* | Cloudflare Turnstile site key for the `/servers/submit/` widget. When unset, no third-party widget script is loaded and the form shows the fallback flow. |
| `TURNSTILE_SECRET_KEY` | Secret | *(required for live submit)* | Server-side Cloudflare Turnstile verification secret. |
| `GITHUB_SUBMISSION_TOKEN` | Secret | *(required for live submit)* | Fine-grained PAT or GitHub App installation token scoped only to `bitebait/otz-site` (`Contents: Read & Write` and `Pull requests: Read & Write`). |
| `GITHUB_REPO` | Plain text (optional) | `bitebait/otz-site` | Target repository (`owner/repo`) where submission pull requests are opened. |
| `ALLOWED_ORIGINS` | Plain text (optional) | `https://otzengine.dev` | Comma-separated list of allowed `Origin` values for `POST /api/submit-server`. |
| `MAX_PENDING_SUBMISSIONS` | Plain text (optional) | `20` | Maximum number of open `server-submission` pull requests allowed at once. |

The benchmarks page publishes absolute v0.2.0 measurements, with the host labeled on every row. The public test server listing keeps the version that server is actually running.

## License

This repository is licensed under the GNU General Public License v3.0 or later (`GPL-3.0-or-later`). See [LICENSE](./LICENSE). Font licenses are included in `public/fonts/`.
