import { languages, locales, pageSlugs, pathFor, siteURL, type Locale } from '../config';
import catalog from '../data/changelog.json';
import { translatedDocs } from '../data/docs';
import release from '../data/release.json';

export async function GET({ site }: { site?: URL }) {
  const docs = await translatedDocs();
  const entries: [string, Locale[]][] = [
    ...pageSlugs.map((slug): [string, Locale[]] => [slug, languages]),
    ...docs,
  ];
  const absolute = (code: Locale, slug: string) => new URL(pathFor(code, slug), site ?? siteURL).href;
  const lastmod = catalog.entries.find((entry) => entry.tag === release.tag)?.date;
  const lastmodTag = lastmod && /^\d{4}-\d{2}-\d{2}$/.test(lastmod) ? `<lastmod>${lastmod}</lastmod>` : '';
  const urls = entries.map(([slug, codes]) => codes.map((code) => {
    const alternates = codes.map((language) => `<xhtml:link rel="alternate" hreflang="${locales[language].lang}" href="${absolute(language, slug)}" />`);
    if (codes.includes('en')) alternates.push(`<xhtml:link rel="alternate" hreflang="x-default" href="${absolute('en', slug)}" />`);
    return `<url><loc>${absolute(code, slug)}</loc>${lastmodTag}${alternates.join('')}</url>`;
  }).join('\n')).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
