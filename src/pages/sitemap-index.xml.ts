import { siteURL } from '../config';

export function GET({ site }: { site?: URL }) {
  const sitemap = new URL('/sitemap.xml', site ?? siteURL).href;
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><sitemap><loc>${sitemap}</loc></sitemap></sitemapindex>\n`, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
