import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { locales } from '../src/config.ts';

const docSlugs = ['index', 'install', 'migration', 'upgrading', 'operations', 'compatibility', 'configuration', 'security', 'contributing'];
const assets = {
  'otz-logo-dark.svg': 'src/assets/otz-logo-dark-r1.svg',
  'otz-mark.svg': 'public/favicon.svg',
  'otz-cli.png': 'public/media/otz-cli-r1.png',
};

const languages = Object.keys(locales);
const docsRoot = 'src/content/docs';

function verifyLocalDocs() {
  const problems = [];
  for (const locale of languages) {
    const expectedLang = locales[locale].lang;
    for (const slug of docSlugs) {
      const relative = `${docsRoot}/${locale}/${slug}.md`;
      const file = fileURLToPath(new URL(`../${relative}`, import.meta.url));
      let raw;
      try {
        raw = readFileSync(file, 'utf8');
      } catch {
        problems.push(`Missing doc page: ${relative}`);
        continue;
      }
      const fm = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw);
      if (!fm) {
        problems.push(`Missing frontmatter in ${relative}`);
        continue;
      }
      const [, header, body] = fm;
      if (!/^title:\s*.+/m.test(header)) problems.push(`Missing title in ${relative}`);
      const langMatch = /^lang:\s*["']?([^"'\n]+)["']?/m.exec(header);
      if (!langMatch || langMatch[1].trim() !== expectedLang) {
        problems.push(`Expected lang "${expectedLang}" in ${relative}`);
      }
      if (/^\s*badge:\s*EN\b/m.test(header)) {
        problems.push(`Untranslated EN badge in ${relative}`);
      }
      if (locale !== 'en' && /<div\s+lang=["']en["']>/i.test(body)) {
        problems.push(`English fallback block in ${relative}`);
      }
      if (!body.trim()) problems.push(`Empty doc body in ${relative}`);
    }
  }
  return problems;
}

export function assertChangelogSync({ markdown, catalog, releaseTag, requireRelease }) {
  const versions = [];
  const seen = new Set();
  for (const line of String(markdown || '').split('\n')) {
    const match = /^## (v\d+\.\d+\.\d+)\b/.exec(line);
    if (!match || seen.has(match[1])) continue;
    seen.add(match[1]);
    versions.push(match[1]);
  }
  const entries = Array.isArray(catalog?.entries) ? catalog.entries : [];
  for (const tag of versions) {
    const entry = entries.find((item) => item && item.tag === tag);
    if (!entry) throw new Error(`Missing changelog entry for ${tag}`);
    for (const locale of ['en', 'es', 'pt-br']) {
      const summary = entry.summary?.[locale];
      if (typeof summary !== 'string' || !summary.trim()) throw new Error(`Missing changelog translation for ${tag} (${locale})`);
    }
  }
  if (requireRelease) {
    const latest = versions[0];
    if (!latest) throw new Error('Missing published version in CHANGELOG.md');
    if (releaseTag !== latest) throw new Error(`release.json ${releaseTag || 'missing'} does not match ${latest}`);
  }
}

function readLocalJson(relative) {
  const file = fileURLToPath(new URL(`../${relative}`, import.meta.url));
  let raw;
  try {
    raw = readFileSync(file, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return undefined;
    throw new Error(`${relative} could not be read`);
  }
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error(`${relative} is not valid JSON`);
  }
}

function sync() {
  const args = process.argv.slice(2);
  const check = args.includes('--check');
  const releaseMode = args.includes('--release');
  const { OTZ_ENGINE_REPO: repository, OTZ_ENGINE_REF: ref } = process.env;
  if (!repository || !ref || args.some((arg) => arg !== '--check' && arg !== '--release')) {
    throw new Error('Usage: OTZ_ENGINE_REPO=<engine-checkout> OTZ_ENGINE_REF=<engine-ref> node scripts/sync-docs.mjs [--check] [--release]');
  }

  function show(args, label) {
    try {
      return execFileSync('git', ['-C', repository, 'show', '--no-color', ...args], { maxBuffer: 8 * 1024 * 1024 });
    } catch {
      throw new Error(`Git could not read ${label} from the engine checkout. Check OTZ_ENGINE_REPO and OTZ_ENGINE_REF.`);
    }
  }

  const revision = show(['--no-patch', '--format=%H', '--end-of-options', `${ref}^{commit}`], 'the selected ref').toString().trim();
  const read = (path) => show([`${revision}:${path}`], path);

  const outputs = new Map();
  for (const [source, destination] of Object.entries(assets)) {
    outputs.set(destination, read(`docs/assets/${source}`));
  }

  const drift = [];
  const pendingWrites = [];
  for (const [relative, content] of outputs) {
    const file = fileURLToPath(new URL(`../${relative}`, import.meta.url));
    const bytes = Buffer.isBuffer(content) ? content : Buffer.from(content);
    let current;
    try {
      current = readFileSync(file);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
    if (current?.equals(bytes)) continue;
    if (check) drift.push(relative);
    else pendingWrites.push([file, bytes]);
  }
  const problems = verifyLocalDocs();
  if (drift.length) problems.push(`Run sync-docs to update:\n${drift.join('\n')}`);
  try {
    assertChangelogSync({
      markdown: read('CHANGELOG.md').toString(),
      catalog: readLocalJson('src/data/changelog.json'),
      releaseTag: readLocalJson('src/data/release.json')?.tag,
      requireRelease: releaseMode || /^v\d+\.\d+\.\d+$/.test(ref),
    });
  } catch (error) {
    problems.push(error.message);
  }
  if (problems.length) throw new Error(problems.join('\n'));
  for (const [file, bytes] of pendingWrites) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, bytes);
  }
  console.log(`${check ? 'Verified' : 'Synced'} ${languages.length * docSlugs.length} docs and ${Object.keys(assets).length} assets.`);
}

function invokedDirectly() {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(entry);
  } catch {
    return import.meta.url === pathToFileURL(entry).href;
  }
}

if (invokedDirectly()) {
  try {
    sync();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
