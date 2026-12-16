import { siteURL } from '../config';

export function GET({ site }: { site?: URL }) {
  return new Response(`User-agent: *\nAllow: /\nSitemap: ${new URL('/sitemap-index.xml', site ?? siteURL).href}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
