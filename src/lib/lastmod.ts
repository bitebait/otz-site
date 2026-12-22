import { readdirSync } from 'node:fs';
import catalog from '../data/changelog.json' with { type: 'json' };
import release from '../data/release.json' with { type: 'json' };
import { latestOf } from '../../scripts/lastmod.mjs';

const repoRoot = process.cwd();

function serverSources(): string[] {
  try {
    return readdirSync('src/data/servers')
      .filter((name) => name.endsWith('.json'))
      .sort()
      .map((name) => `src/data/servers/${name}`);
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return [];
    throw error;
  }
}

export function releaseDate(): string {
  const dated = catalog.entries.find((entry) => entry.tag === release.tag)?.date ?? '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dated)) return dated;
  throw new Error('changelog is missing the current release date');
}

export function sourcesFor(locale: string, slug: string): string[] {
  if (slug === 'docs') return [`src/content/docs/${locale}/index.md`];
  if (slug.startsWith('docs/')) return [`src/content/docs/${locale}/${slug.slice('docs/'.length)}.md`];
  const copy = slug === '' || slug === 'roadmap' ? [`src/data/i18n/${locale}.json`] : [];
  if (slug === '') return ['src/pages/[lang]/index.astro', 'src/pages/index.astro', ...copy];
  if (slug === 'download') return ['src/data/download.ts'];
  if (slug === 'changelog') return ['src/data/changelog.json'];
  if (slug === 'compare') return ['src/components/Benchmarks.astro', 'src/data/method.ts'];
  if (slug === 'faq') return ['src/data/faq.ts'];
  if (slug === 'servers') return ['src/data/servers.ts', ...serverSources()];
  if (slug === 'media') return ['src/data/media.ts'];
  return ['src/data/pages.ts', ...copy];
}

export function modifiedFor(locale: string, slug: string): string {
  return latestOf(repoRoot, sourcesFor(locale, slug), releaseDate());
}
