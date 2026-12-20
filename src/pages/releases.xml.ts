import { engine, siteURL } from '../config.ts';
import catalog from '../data/changelog.json' with { type: 'json' };

function xml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;',
  }[char] ?? char));
}

function stamp(day: string) {
  return `${day}T00:00:00Z`;
}

export function buildFeed(origin: string) {
  const entries = catalog.entries.filter((entry) => entry.tag && /^\d{4}-\d{2}-\d{2}$/.test(entry.date) && entry.summary?.en);
  const updated = entries.map((entry) => entry.date).sort().at(-1) || '1970-01-01';
  const items = entries.map((entry) => [
    '<entry>',
    `<title>${xml(`OTZ ${entry.tag}`)}</title>`,
    `<id>${xml(`${origin}/releases.xml#${entry.tag}`)}</id>`,
    `<updated>${stamp(entry.date)}</updated>`,
    `<link rel="alternate" href="${xml(`${engine}/releases/tag/${entry.tag}`)}" />`,
    `<link rel="related" href="${xml(`${origin}/en/changelog/`)}" />`,
    `<summary type="text">${xml(entry.summary.en)}</summary>`,
    '</entry>',
  ].join('')).join('\n');
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom">',
    '<title>OTZ Releases</title>',
    `<id>${xml(`${origin}/releases.xml`)}</id>`,
    `<updated>${stamp(updated)}</updated>`,
    `<link rel="self" type="application/atom+xml" href="${xml(`${origin}/releases.xml`)}" />`,
    `<link rel="alternate" href="${xml(`${origin}/en/changelog/`)}" />`,
    items,
    '</feed>',
    '',
  ].join('\n');
}

export function GET({ site }: { site?: URL }) {
  const origin = (site ?? new URL(siteURL)).origin;
  return new Response(buildFeed(origin), {
    headers: { 'Content-Type': 'application/atom+xml; charset=utf-8' },
  });
}
