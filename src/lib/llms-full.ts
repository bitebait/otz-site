import { readFileSync } from 'node:fs';
import path from 'node:path';

const docsDir = path.join(process.cwd(), 'src/content/docs/en');
const included = ['index', 'install', 'migration', 'upgrading', 'operations', 'compatibility', 'security'];

function titleOf(markdown: string, fallback: string) {
  return /^title:\s*"([^"]+)"/m.exec(markdown)?.[1] || fallback;
}

function bodyOf(markdown: string) {
  return markdown
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function buildLlmsFull(tag: string, origin: string) {
  const lines = [
    '# OTZ',
    '',
    `> OTZ is an open-source OpenTibia 8.60 server engine in Go for TFS 0.4 datapacks (tested on r3749 to r3973). English documentation for release ${tag}. License: GPL-3.0-or-later.`,
    `> v0.3.0 is in final testing, with no release date yet. Production stays on ${tag}. ${origin}/en/roadmap/#v0-3-0-preview`,
    `> Short summary: ${origin}/llms.txt`,
    `> Release feed: ${origin}/releases.xml`,
    '> Newest release, always current: https://github.com/bitebait/otz/releases/latest',
    '',
  ];
  for (const name of included) {
    const raw = readFileSync(path.join(docsDir, `${name}.md`), 'utf8');
    lines.push(`## ${titleOf(raw, name)}`, '', bodyOf(raw), '');
  }
  lines.push(
    '## config.lua reference',
    '',
    `The key-by-key reference stays on its own page: ${origin}/en/docs/configuration/.`,
    '',
  );
  return `${lines.join('\n').trim()}\n`;
}
