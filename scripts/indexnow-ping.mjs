import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const siteRoot = fileURLToPath(new URL('..', import.meta.url));
const endpoint = 'https://api.indexnow.org/indexnow';

export function parseArgs(argv) {
  const args = {
    dryRun: false,
    urls: [],
    baseRef: '',
    sitemap: path.join(siteRoot, 'dist/sitemap.xml'),
    repo: siteRoot,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (token === '--dry-run') args.dryRun = true;
    else if (token === '--base-ref') args.baseRef = argv[++index] || '';
    else if (token === '--urls') args.urls = String(argv[++index] || '').split(',').map((item) => item.trim()).filter(Boolean);
    else if (token === '--sitemap') args.sitemap = argv[++index] || args.sitemap;
    else if (token === '--repo') args.repo = argv[++index] || siteRoot;
  }
  return args;
}

export function sitemapLocs(xml) {
  return [...String(xml).matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((match) => match[1]);
}

export function changedFiles(repo, baseRef) {
  if (!baseRef) return [];
  try {
    return split(execFileSync('git', ['-C', repo, 'diff', '--name-only', `${baseRef}...HEAD`], { encoding: 'utf8' }));
  } catch {
    return split(execFileSync('git', ['-C', repo, 'diff', '--name-only', baseRef, 'HEAD'], { encoding: 'utf8' }));
  }
}

function split(value) {
  return String(value).split('\n').map((line) => line.trim()).filter(Boolean);
}

function pathnameOf(value) {
  try {
    return new URL(value).pathname;
  } catch {
    return '';
  }
}

export function urlsForChanges(files, locs) {
  const wanted = new Set();
  const addPath = (...targets) => {
    for (const loc of locs) {
      if (targets.includes(pathnameOf(loc))) wanted.add(loc);
    }
  };
  const addPrefix = (prefix) => {
    for (const loc of locs) {
      if (pathnameOf(loc).startsWith(prefix)) wanted.add(loc);
    }
  };
  for (const file of files) {
    const rel = String(file).replace(/\\/g, '/').replace(/^\.\//, '');
    const doc = /^src\/content\/docs\/(en|es|pt-br)\/(.+)\.md$/.exec(rel);
    if (doc) {
      const page = doc[2] === 'index' ? '' : `${doc[2]}/`;
      addPath(`/${doc[1]}/docs/${page}`);
      continue;
    }
    const copy = /^src\/data\/i18n\/(en|es|pt-br)\.json$/.exec(rel);
    if (copy) {
      addPrefix(`/${copy[1]}/`);
      continue;
    }
    if (rel === 'src/data/download.ts') {
      addPath('/en/download/', '/es/download/', '/pt-br/download/');
      continue;
    }
    if (rel === 'src/data/changelog.json') {
      addPath('/en/changelog/', '/es/changelog/', '/pt-br/changelog/');
      continue;
    }
    if (rel === 'src/data/media.ts') {
      addPath('/en/media/', '/es/media/', '/pt-br/media/');
      continue;
    }
    if (rel === 'src/data/servers.ts' || rel.startsWith('src/data/servers/')) {
      addPath('/en/servers/', '/es/servers/', '/pt-br/servers/', '/en/servers/submit/', '/es/servers/submit/', '/pt-br/servers/submit/');
      continue;
    }
    if (rel === 'src/components/Benchmarks.astro') {
      addPath('/en/compare/', '/es/compare/', '/pt-br/compare/');
      continue;
    }
    if (
      rel.startsWith('src/components/')
      || rel.startsWith('src/layouts/')
      || rel.startsWith('src/styles/')
      || rel === 'src/pages/[lang]/[...page]/index.astro'
      || rel === 'src/data/pages.ts'
      || rel === 'src/data/ui.ts'
    ) {
      for (const loc of locs) wanted.add(loc);
      continue;
    }
    if (rel === 'src/pages/[lang]/index.astro' || rel === 'src/pages/index.astro') {
      addPath('/en/', '/es/', '/pt-br/');
    }
  }
  return [...wanted];
}

export function filterExplicit(urls, locs) {
  const known = new Set(locs);
  return urls.filter((url) => known.has(url));
}

function readKey(read) {
  return JSON.parse(read(path.join(siteRoot, 'src/data/indexnow.json'), 'utf8'));
}

export async function runIndexNow(argv, deps = {}) {
  const args = parseArgs(argv);
  const read = deps.readFileSync || readFileSync;
  const files = args.baseRef ? changedFiles(args.repo, args.baseRef) : [];
  if (!args.urls.length && !files.length) return { dryRun: args.dryRun, count: 0, urls: [] };
  let xml = deps.sitemapText;
  if (xml == null) xml = read(args.sitemap, 'utf8');
  const locs = sitemapLocs(xml);
  const urls = [...new Set(args.urls.length ? filterExplicit(args.urls, locs) : urlsForChanges(files, locs))];
  const result = { dryRun: args.dryRun, count: urls.length, urls };
  if (!urls.length || args.dryRun) return result;
  const keyData = readKey(read);
  const payload = {
    host: new URL(keyData.keyLocation).host,
    key: keyData.key,
    keyLocation: keyData.keyLocation,
    urlList: urls,
  };
  const fetchImpl = deps.fetch || fetch;
  const response = await fetchImpl(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });
  if (!response.ok && response.status !== 202) throw new Error(`IndexNow replied ${response.status}`);
  result.status = response.status;
  return result;
}

const invoked = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (invoked) {
  runIndexNow(process.argv.slice(2)).then((result) => {
    console.log(JSON.stringify(result));
  }).catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
