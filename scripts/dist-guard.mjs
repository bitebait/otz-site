import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { assertHeaderPolicy, markdownRegions, scriptHashes } from './cloudflare-headers.mjs';
import { publishedJavascriptHref } from './markdown-guard.mjs';

// Room for a few more inline scripts before a Content-Security-Policy line
// reaches the 2000 character header limit.
export const maxInlineScriptHashes = 24;

const contentExtensions = new Set(['.html', '.htm', '.txt', '.xml', '.svg', '.json']);
const placeholder = /\{\{[^{}]{0,200}\}\}/;
const docsPage = /^(?:en|es|pt-br)\/docs\/.+\.html$/i;

function posix(value) {
  return value.split(path.sep).join('/');
}

function isNameStart(char) {
  return /[A-Za-z_:]/.test(char || '');
}

function isNameChar(char) {
  return /[A-Za-z0-9_:\-.]/.test(char || '');
}

// Browsers keep `>` inside quotes and accept an attribute glued to a quote or a slash.
function eachStartTag(html, visit) {
  const length = html.length;
  let index = 0;
  while (index < length) {
    const start = html.indexOf('<', index);
    if (start === -1) return;
    if (html.startsWith('<!--', start)) {
      const end = html.indexOf('-->', start + 4);
      index = end === -1 ? length : end + 3;
      continue;
    }
    if (html.startsWith('<!', start) || html.startsWith('<?', start) || html.startsWith('</', start)) {
      index = start + 1;
      continue;
    }
    let cursor = start + 1;
    if (!/[A-Za-z]/.test(html[cursor] || '')) {
      index = start + 1;
      continue;
    }
    cursor += 1;
    while (cursor < length && /[\w:-]/.test(html[cursor])) cursor += 1;
    const attrs = [];
    while (cursor < length && html[cursor] !== '>') {
      const char = html[cursor];
      if (char === '/' || /\s/.test(char)) {
        cursor += 1;
        continue;
      }
      if (!isNameStart(char)) {
        cursor += 1;
        continue;
      }
      const nameStart = cursor;
      cursor += 1;
      while (cursor < length && isNameChar(html[cursor])) cursor += 1;
      const name = html.slice(nameStart, cursor);
      while (cursor < length && html[cursor] !== '>' && /\s/.test(html[cursor])) cursor += 1;
      let value = '';
      if (html[cursor] === '=') {
        cursor += 1;
        while (cursor < length && /\s/.test(html[cursor])) cursor += 1;
        const quote = html[cursor];
        if (quote === '"' || quote === "'") {
          cursor += 1;
          const valueStart = cursor;
          while (cursor < length && html[cursor] !== quote) cursor += 1;
          value = html.slice(valueStart, cursor);
          if (html[cursor] === quote) cursor += 1;
        } else {
          const valueStart = cursor;
          while (cursor < length && html[cursor] !== '>' && !/\s/.test(html[cursor])) cursor += 1;
          value = html.slice(valueStart, cursor);
        }
      }
      attrs.push({ name, value });
    }
    if (html[cursor] === '>') cursor += 1;
    visit(attrs);
    index = cursor > start ? cursor : start + 1;
  }
}

function attributeNamed(attrs, name) {
  return attrs.find((attr) => attr.name.toLowerCase() === name);
}

export function sidebarHasPopover(html) {
  let found = false;
  eachStartTag(keepOpeningTags(html), (attrs) => {
    if (found) return;
    const id = attributeNamed(attrs, 'id');
    if (!id || id.value.toLowerCase() !== 'starlight__sidebar') return;
    found = Boolean(attributeNamed(attrs, 'popover'));
  });
  return found;
}

function classTokens(tag) {
  const found = /\bclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i.exec(tag);
  return (found?.[1] ?? found?.[2] ?? found?.[3] ?? '').split(/\s+/).filter(Boolean);
}

// A closing div does not repeat class="md-table-wrap", so follow every open div.
function bareTable(region) {
  const token = /<\/?([a-zA-Z][\w:-]*)\b[^>]*>/g;
  const divWrap = [];
  let match;
  while ((match = token.exec(region))) {
    const name = match[1].toLowerCase();
    const closing = match[0].startsWith('</');
    if (name === 'table' && !closing && !divWrap.includes(true)) return true;
    if (name !== 'div' || match[0].endsWith('/>')) continue;
    if (closing) divWrap.pop();
    else divWrap.push(classTokens(match[0]).includes('md-table-wrap'));
  }
  return false;
}

export function unwrappedMarkdownTable(html) {
  return markdownRegions(html).some((region) => bareTable(region));
}

function keepOpeningTags(html) {
  const open = /<(script|style)\b[^>]*>/gi;
  let out = '';
  let cursor = 0;
  let match;
  while ((match = open.exec(html))) {
    out += html.slice(cursor, match.index + match[0].length);
    const closer = new RegExp(`</${match[1]}\\s*>`, 'ig');
    closer.lastIndex = open.lastIndex;
    const end = closer.exec(html);
    if (!end) return out;
    out += end[0];
    cursor = end.index + end[0].length;
    open.lastIndex = cursor;
  }
  return out + html.slice(cursor);
}

const handlerName = /^on[a-z]{3,}$/i;

export function inlineHandlerAttribute(html) {
  let hit = false;
  eachStartTag(keepOpeningTags(html), (attrs) => {
    if (hit) return;
    hit = attrs.some((attr) => handlerName.test(attr.name));
  });
  return hit;
}

const pendingPlaceholder = /\{\{\s*PENDING_/;
const jsonLdType = /\btype\s*=\s*(?:"application\/ld\+json"|'application\/ld\+json'|application\/ld\+json)(?=[\s/]|$)/i;

function decodeNumericEntities(value) {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (full, hex) => {
      const code = Number.parseInt(hex, 16);
      return code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : full;
    })
    .replace(/&#(\d+);/g, (full, num) => {
      const code = Number(num);
      return code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : full;
    });
}

export function pipeTitleDelimiter(html) {
  for (const match of String(html).matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)) {
    const text = decodeNumericEntities(match[1]).replace(/\s+/g, ' ').trim();
    if (/ \| OTZ$/.test(text)) return true;
  }
  return false;
}

export function bareExternalArrow(html) {
  return /\u2197(?!\uFE0E)/.test(decodeNumericEntities(String(html)));
}

const namedEntities = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  aacute: 'á',
  eacute: 'é',
  iacute: 'í',
  oacute: 'ó',
  uacute: 'ú',
  ntilde: 'ñ',
  ccedil: 'ç',
  atilde: 'ã',
  otilde: 'õ',
};

function decodeText(value) {
  return decodeNumericEntities(String(value)).replace(/&([A-Za-z]+);/g, (full, name) => (
    Object.prototype.hasOwnProperty.call(namedEntities, name) ? namedEntities[name] : full
  ));
}

function tabPanelSlices(html) {
  const starts = [];
  for (const match of html.matchAll(/<div\b[^>]*\brole\s*=\s*(?:"tabpanel"|'tabpanel')[^>]*>/gi)) {
    starts.push(match.index);
  }
  if (!starts.length) return [html];
  const parts = [];
  if (starts[0] > 0) parts.push(html.slice(0, starts[0]));
  for (let index = 0; index < starts.length; index += 1) {
    const end = index + 1 < starts.length ? starts[index + 1] : html.length;
    parts.push(html.slice(starts[index], end));
  }
  return parts;
}

const staleLogin = /overlapping login|inicios de sesión solapados|intentos de login superpuestos|logins sobrepostos|tentativas de login sobrepostas/i;
const staleBind = /binds only to the address set in|aceita conexões apenas no endereço configurado em|escucha solo en la dirección/i;
const staleExtras = /Extras:\s*Cast,\s*Anti-exploit/;
const loopbackListen = 'Listening: 127.0.0.1:7171';
const loopbackForce = 'TFS_FORCE_LOOPBACK=1 ./otz';

function stripTags(value) {
  return value.replace(/<[^>]+>/g, '');
}

export function stalePublishedFact(html) {
  const text = decodeText(html);
  if (staleLogin.test(text)) return 'published page repeats a stale login lockout claim';
  if (staleBind.test(text)) return 'published page repeats a stale bind address claim';
  // Terminal labels and values sit in sibling spans. Slice first so one tab
  // cannot borrow the command from another, then match the visible text.
  for (const part of tabPanelSlices(text)) {
    const plain = stripTags(part);
    if (staleExtras.test(plain)) return 'published page repeats a stale extras line';
    if (plain.includes(loopbackListen) && !plain.includes(loopbackForce)) {
      return 'published page shows loopback listen without TFS_FORCE_LOOPBACK=1 ./otz in the same tab';
    }
  }
  return '';
}

const originDefectPatterns = [
  /\binherited (?:tfs 0\.4 )?fixes/i,
  /\bcorrecciones heredadas/i,
  /\bcorre[\u00e7c][\u00f5o]es herdadas/i,
  /\bwhat failed in tfs 0\.4/i,
  /\bqu[\u00e9e] fallaba en tfs 0\.4/i,
  /\bo que falhava no tfs 0\.4/i,
  /\bbugs? (?:from|in|of) tfs 0\.4/i,
  /\bfallos? cl[\u00e1a]sicos?[^.!?]{0,80}tfs 0\.4/i,
  /\bfalhas? cl[\u00e1a]ssicas?[^.!?]{0,80}tfs 0\.4/i,
  /\blong-standing 8\.60 bugs/i,
  /\bfallos cl[\u00e1a]sicos del ecosistema 8\.60/i,
  /\bbugs antigos do ecossistema 8\.60/i,
  /\bcloses known dupes/i,
  /\bcierra dupes conocidos/i,
  /\bfecha dupes conhecidos/i,
  /\bknown economy dupes/i,
  /\bdupes conocidos de econom[\u00edi]a/i,
  /\bdupes conhecidos na economia/i,
  /\bfixes that come built in/i,
  /\bcorrecciones que vienen incluidas/i,
  /\bcorre[\u00e7c][\u00f5o]es que v[\u00eae]m junto/i,
  /\b(?:corrige|corrigindo|fixes?|fixed|resuelve|soluciona) (?:defeitos?|bugs?|falhas?|fallos?|errores?|erros?|errors?|issues?|problemas?|problems?) (?:do|de|del|from|in) (?:tfs ?0\.4|c\+\+)/i,
  /\b(?:bugs?|erros?|errores|defeitos?|fallos?|falhas?) (?:do|de|del|of|in|from) (?:tfs ?0\.4|c\+\+)/i,
  /\b(?:tfs ?0\.4|c\+\+)(?:'s)? (?:bugs?|defects?|issues?)/i,
];

export function originDefectClaim(html) {
  const text = decodeText(stripTags(String(html))).replace(/\s+/g, ' ');
  for (const pattern of originDefectPatterns) {
    if (pattern.test(text)) return 'published page claims an origin defect fix';
  }
  return '';
}

export function publishedPlaceholder(value) {
  const raw = String(value);
  if (pendingPlaceholder.test(raw)) return true;
  const stripped = raw
    .replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi, (full, attrs) => (jsonLdType.test(attrs) ? full : ''))
    .replace(/<pre\b[^>]*>[\s\S]*?<\/pre>/gi, '')
    .replace(/<code\b[^>]*>[\s\S]*?<\/code>/gi, '');
  return placeholder.test(stripped);
}

export function assertHashBudget(source, hashes, max = maxInlineScriptHashes) {
  if (!(hashes instanceof Set) || hashes.size === 0) throw new Error('no inline script hash was produced');
  if (hashes.size > max) throw new Error(`inline script hash budget exceeded: ${hashes.size} > ${max}`);
  assertHeaderPolicy(source);
  const listed = new Set(source.match(/'sha256-[^']+'/g) || []);
  for (const hash of hashes) {
    if (!listed.has(hash)) throw new Error('Content-Security-Policy is missing an inline script hash');
  }
  for (const hash of listed) {
    if (!hashes.has(hash)) throw new Error('Content-Security-Policy lists an inline script hash that no page uses');
  }
  const scriptLines = source.split('\n').filter((line) => /(?:^|\s)script-src /.test(line));
  if (!scriptLines.length) throw new Error('Content-Security-Policy is missing an inline script hash');
  for (const line of scriptLines) {
    for (const hash of hashes) {
      if (!line.includes(hash)) throw new Error('Content-Security-Policy is missing an inline script hash');
    }
  }
}

export async function guardDist(root, options = {}) {
  const started = Date.now();
  const max = options.maxInlineScriptHashes ?? maxInlineScriptHashes;
  const limit = Number.isFinite(options.maxMs) ? options.maxMs : 2000;
  const dir = path.resolve(root);
  const names = await readdir(dir, { recursive: true });
  const hashes = new Set();
  let htmlFiles = 0;
  let docs = 0;
  for (const name of names) {
    const rel = posix(String(name));
    const ext = path.extname(rel).toLowerCase();
    if (!contentExtensions.has(ext)) continue;
    const file = path.join(dir, String(name));
    if (!(await stat(file)).isFile()) continue;
    const text = await readFile(file, 'utf8');
    if (publishedPlaceholder(text)) {
      throw new Error(`published file includes a draft placeholder: ${rel}`);
    }
    if (ext === '.svg' || ext === '.html' || ext === '.htm') {
      if (publishedJavascriptHref(text)) throw new Error(`published page includes a javascript URL: ${rel}`);
      if (inlineHandlerAttribute(text)) throw new Error(`published page includes an inline event handler: ${rel}`);
    }
    if (ext !== '.html' && ext !== '.htm') continue;
    htmlFiles += 1;
    if (pipeTitleDelimiter(text)) throw new Error(`published page uses a pipe title delimiter: ${rel}`);
    if (bareExternalArrow(text)) throw new Error(`published page includes a bare external arrow: ${rel}`);
    const stale = stalePublishedFact(text);
    if (stale) throw new Error(`${stale}: ${rel}`);
    const origin = originDefectClaim(text);
    if (origin) throw new Error(`${origin}: ${rel}`);
    if (unwrappedMarkdownTable(text)) throw new Error(`markdown table is outside its scroll container: ${rel}`);
    if (docsPage.test(rel)) {
      docs += 1;
      if (!sidebarHasPopover(text)) throw new Error(`docs sidebar is missing the popover attribute: ${rel}`);
    }
    for (const hash of scriptHashes(text)) hashes.add(hash);
  }
  if (!htmlFiles) throw new Error('built pages are missing');
  if (!docs) throw new Error('built docs pages are missing');
  let headers;
  try {
    headers = await readFile(path.join(dir, '_headers'), 'utf8');
  } catch (error) {
    if (error?.code === 'ENOENT') throw new Error('security headers are missing');
    throw error;
  }
  assertHashBudget(headers, hashes, max);
  const ms = Date.now() - started;
  if (ms > limit) throw new Error(`dist guard exceeded ${limit}ms (${ms})`);
  return { ms, htmlFiles, docs, hashes: hashes.size };
}

const invoked = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (invoked) {
  const root = process.argv[2] || 'dist';
  guardDist(root).then((result) => {
    console.log(`dist guard passed in ${result.ms}ms (${result.htmlFiles} html, ${result.docs} docs, ${result.hashes} hashes)`);
  }).catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
