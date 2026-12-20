import { readFileSync } from 'node:fs';
import sharp from 'sharp';

export function wordmarkFrom(logo) {
  return String(logo)
    .replace(/<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
    .replace(/<text\b[\s\S]*?<\/text>/g, '')
    .trim();
}

function bundledLogo() {
  return readFileSync(new URL('../src/assets/otz-logo-dark-r1.svg', import.meta.url), 'utf8');
}

const localeLabel = { en: 'EN', es: 'ES', 'pt-br': 'PT-BR' };

function xml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;',
  }[char]));
}

export function wrapTitle(value, limit = 26) {
  const words = String(value).trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > limit && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

export function cardSvg({ title, section, locale, logo }) {
  const wordmark = wordmarkFrom(logo || bundledLogo());
  const lines = wrapTitle(title);
  const size = lines.length > 2 ? 46 : 58;
  const gap = lines.length > 2 ? 58 : 72;
  const titleY = 292;
  const titleText = lines.map((line, index) => (
    `<tspan x="72" dy="${index === 0 ? 0 : gap}">${xml(line)}</tspan>`
  )).join('');
  const mark = localeLabel[locale] || 'EN';
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#111317"/>
  <rect width="10" height="630" fill="#00ADD8"/>
  <g transform="translate(72 48) scale(1.45)">${wordmark}</g>
  <text x="72" y="188" fill="#A1A1AA" font-family="Roboto Mono, DejaVu Sans Mono, monospace" font-size="16" letter-spacing="3.2">ENGINE · GO</text>
  <text x="72" y="228" fill="#00ADD8" font-family="Roboto Mono, DejaVu Sans Mono, monospace" font-size="22">${xml(section)}</text>
  <text x="72" y="${titleY}" fill="#FAFAFA" font-family="Roboto, DejaVu Sans, sans-serif" font-size="${size}" font-weight="500">${titleText}</text>
  <text x="72" y="574" fill="#A1A1AA" font-family="Roboto Mono, DejaVu Sans Mono, monospace" font-size="22">${xml(mark)} · otzengine.dev</text>
</svg>`;
}

export async function renderDocCard(input) {
  const svg = cardSvg(input);
  return sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
}
