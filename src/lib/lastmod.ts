import catalog from '../data/changelog.json';
import release from '../data/release.json';
import { latestOf } from '../../scripts/lastmod.mjs';

const repoRoot = process.cwd();

export function releaseDate(): string {
  const dated = catalog.entries.find((entry) => entry.tag === release.tag)?.date ?? '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dated)) return dated;
  throw new Error('changelog is missing the current release date');
}

export function sourcesFor(locale: string, slug: string): string[] {
  if (slug === 'docs') return [`src/content/docs/${locale}/index.md`];
  if (slug.startsWith('docs/')) return [`src/content/docs/${locale}/${slug.slice('docs/'.length)}.md`];
  const copy = [`src/data/i18n/${locale}.json`];
  if (slug === '') return ['src/pages/[lang]/index.astro', 'src/pages/index.astro', ...copy];
  if (slug === 'download') return ['src/data/download.ts', ...copy];
  if (slug === 'changelog') return ['src/data/changelog.json', ...copy];
  if (slug === 'compare') return ['src/components/Benchmarks.astro', 'src/data/method.ts', ...copy];
  if (slug === 'faq') return ['src/data/faq.ts', ...copy];
  if (slug === 'servers' || slug === 'servers/submit') return ['src/data/servers.ts', ...copy];
  if (slug === 'media') return ['src/data/media.ts', ...copy];
  return ['src/data/pages.ts', ...copy];
}

export function modifiedFor(locale: string, slug: string): string {
  return latestOf(repoRoot, sourcesFor(locale, slug), releaseDate());
}
