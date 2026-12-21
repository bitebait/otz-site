import { engine, languages, locales, pageSlugs, pathFor, siteURL, type Locale } from '../config';
import { releaseTag } from '../lib/release';
import { editorial } from '../data/ui';

const pains = editorial.en.home.pains;

const pages: Record<string, string> = {
  '': 'Home',
  download: 'Download',
  changelog: 'Changelog',
  compare: 'Benchmarks',
  servers: 'Server directory',
  'servers/submit': 'List your server',
  media: 'Media',
  links: 'Official links',
  roadmap: 'Roadmap',
  about: 'About',
  faq: 'FAQ',
  legal: 'License and privacy',
};

const docs: [string, string][] = [
  ['docs', 'Documentation'],
  ['docs/install', 'Installation'],
  ['docs/migration', 'Migration from TFS 0.4'],
  ['docs/upgrading', 'Upgrading OTZ'],
  ['docs/operations', 'Operations'],
  ['docs/compatibility', 'Compatibility'],
  ['docs/configuration', 'config.lua reference'],
  ['docs/security', 'Security'],
  ['docs/contributing', 'Contributing'],
];

export function GET({ site }: { site?: URL }) {
  const origin = site ?? siteURL;
  const href = (locale: Locale, slug: string) => new URL(pathFor(locale, slug), origin).href;
  const lines = [
    '# OTZ',
    '',
    `> OTZ is an open-source OpenTibia 8.60 server engine in Go for TFS 0.4 datapacks (tested on r3749 to r3973). Current release: ${releaseTag}. License: GPL-3.0-or-later.`,
    '',
    `v0.3.0 is in final testing, with no release date yet. Production stays on ${releaseTag}. ${new URL('/en/roadmap/#v0-3-0-preview', origin).href}`,
    '',
    'OTZ loads your TFS 0.4 datapack with SQLite, MySQL or MariaDB and AAC websites such as MyAAC, Znote AAC or Gesior2012. Ship a single Go binary or Docker image, or rebuild directly with `go build ./cmd/otz`.',
    'Inspect your server folder in read-only mode with `--check` before launch, preview Linux filename case adjustments interactively with `--fix-case`, and verify every published benchmark with open methodology.',
    '',
    `## ${pains.heading}`,
    '',
    pains.lead,
    '',
    ...pains.items.map(([problem, answer]) => `- ${problem}: ${answer}`),
    '',
    `## Benchmarks (${releaseTag})`,
    '',
    '- Shared datapack: TFS 0.4 r3777 (375 monsters, 130 spells, 25 NPCs). The 8.60 server tick is 50 ms.',
    '- Bare-metal, 300 bots, dense arena of 3 floors at 14x10: ticks p99.9 <= 2 ms, GC pauses 0.200 ms per phase / 0.221 ms per cycle, RAM 56.6 to 124.2 MiB, boot 1.02 s, CPU 32.3% of 1 core.',
    '- VM, 64.9 MiB map / 3.15M tiles: boot 5.08 s, 1.36 GiB RAM, end-to-end Global Save 5.18 ms.',
    '- VM, 5 populated houses: end-to-end Global Save 18.05 ms. The 2 and 5 characters in the persistence checks are not a player cap.',
    '',
    '## Official test server',
    '',
    '- https://test.otzengine.dev (ports 7171 and 7172), hosted in Brazil.',
    '',
    '## For agents',
    '',
    `- Full English documentation: ${new URL('/llms-full.txt', origin).href}`,
    `- Release feed: ${new URL('/releases.xml', origin).href}`,
    `- Newest release, always current: ${engine}/releases/latest (feed: ${engine}/releases.atom)`,
    '- Go module: https://pkg.go.dev/github.com/bitebait/otz',
    '',
    '## Pages',
    '',
  ];
  for (const code of languages) {
    lines.push(`### ${locales[code].label}`, '');
    for (const slug of pageSlugs) lines.push(`- [${pages[slug] ?? slug}](${href(code, slug)})`);
    for (const [slug, label] of docs) lines.push(`- [${label}](${href(code, slug)})`);
    lines.push('');
  }
  return new Response(`${lines.join('\n').trim()}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
