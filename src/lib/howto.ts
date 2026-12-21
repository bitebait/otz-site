import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Locale } from '../config';
import type { HowToSection, HowToStep } from './jsonld';

const docsRoot = path.join(process.cwd(), 'src/content/docs');
const cache = new Map<string, HowToStep[]>();

const installHeading = [
  /^download otz$/,
  /^descargar otz$/,
  /^baixar o otz$/,
  /^verify the archive$/,
  /^verificar la descarga$/,
  /^conferir o arquivo baixado$/,
  /^local test with sqlite$/,
  /^prueba local con sqlite$/,
  /^teste local com sqlite$/,
  /^mysql (or|o|ou) mariadb$/,
  /^read-only check\b/,
  /^comprobaci[oó]n de solo lectura\b/,
  /^verifica[cç][aã]o somente leitura\b/,
];

function plain(value: string) {
  return value
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function bodyAfterFrontMatter(markdown: string) {
  return markdown.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
}

function tidy(value: string) {
  return value.replace(/[:：]\s*$/, '').trim();
}

function firstParagraph(section: string) {
  const lines: string[] = [];
  let fence = false;
  for (const line of section.split('\n')) {
    if (line.startsWith('```')) {
      fence = !fence;
      if (lines.length) break;
      continue;
    }
    if (fence) continue;
    if (!line.trim()) {
      if (lines.length) break;
      continue;
    }
    if (/^#{1,6}\s/.test(line) || line.startsWith('|') || line.startsWith('>')) {
      if (lines.length) break;
      continue;
    }
    lines.push(line.trim());
  }
  return tidy(plain(lines.join(' ')));
}

function sections(markdown: string) {
  const body = bodyAfterFrontMatter(markdown);
  const parts = body.split(/^(#{2,3})[ \t]+(.+)$/m);
  const found: { title: string; body: string }[] = [];
  for (let index = 1; index < parts.length; index += 3) {
    found.push({ title: parts[index + 1].trim(), body: parts[index + 2] || '' });
  }
  return found;
}

function installSteps(markdown: string): HowToStep[] {
  return sections(markdown).flatMap((section) => {
    const name = plain(section.title).toLowerCase();
    if (!installHeading.some((pattern) => pattern.test(name))) return [];
    const text = firstParagraph(section.body);
    return [{ name: plain(section.title), text: text || plain(section.title) }];
  });
}

function followingCommand(lines: string[], start: number) {
  let open = -1;
  for (let index = start; index < lines.length && index < start + 8; index += 1) {
    const line = lines[index];
    if (line.startsWith('```')) {
      if (open === -1) {
        open = index;
        continue;
      }
      return lines.slice(open + 1, index).map((entry) => entry.trim()).filter(Boolean).join(' ');
    }
    if (open === -1 && line.trim() && !/^\d+\.\s/.test(line.trim())) continue;
    if (open === -1 && /^\d+\.\s/.test(line.trim())) break;
  }
  return '';
}

function migrationSteps(markdown: string): HowToStep[] {
  const lines = bodyAfterFrontMatter(markdown).split('\n');
  const steps: HowToStep[] = [];
  for (let index = 0; index < lines.length; index += 1) {
    const match = /^(\d+)\.\s+\*\*(.+?)\*\*\.?\s*(.*)$/.exec(lines[index].trim());
    if (!match) continue;
    const name = plain(match[2]).replace(/[.:]$/, '');
    let rest = tidy(plain(match[3]));
    const command = followingCommand(lines, index + 1);
    if (command && /\b(run|ejecuta|execute|rode|with|con|com)$/i.test(rest)) rest = `${rest}: ${command}`;
    steps.push({ name, text: rest || name });
  }
  return steps;
}

const sectionCache = new Map<string, HowToSection[]>();

export function migrationSections(locale: Locale): HowToSection[] {
  const hit = sectionCache.get(locale);
  if (hit) return hit;
  const markdown = readFileSync(path.join(docsRoot, locale, 'migration.md'), 'utf8');
  const body = bodyAfterFrontMatter(markdown);
  const block = body.split(/^## /m).find((chunk) => /5 (steps|pasos|passos)/i.test(chunk.split('\n')[0] || ''));
  const sections = (block || '').split(/^### /m).slice(1).flatMap((part) => {
    const lines = part.split('\n');
    const name = lines[0]?.trim() || '';
    const steps = migrationSteps(lines.slice(1).join('\n'));
    return name && steps.length ? [{ name, steps }] : [];
  });
  sectionCache.set(locale, sections);
  return sections;
}

export function guideSteps(locale: Locale, guide: 'install' | 'migration'): HowToStep[] {
  if (guide === 'migration') return migrationSections(locale)[0]?.steps ?? [];
  const key = `${locale}/${guide}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const markdown = readFileSync(path.join(docsRoot, locale, `${guide}.md`), 'utf8');
  const steps = installSteps(markdown);
  cache.set(key, steps);
  return steps;
}
