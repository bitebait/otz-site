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

export function jsonLdBodies(html) {
  const found = [];
  const pattern = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let match;
  while ((match = pattern.exec(String(html)))) {
    if (!jsonLdType.test(match[1])) continue;
    found.push(match[2].trim());
  }
  return found;
}

export function assertJsonLd(html, rel) {
  const bodies = jsonLdBodies(html);
  for (const body of bodies) {
    let parsed;
    try {
      parsed = JSON.parse(body);
    } catch {
      throw new Error(`JSON-LD does not parse: ${rel}`);
    }
    if (!parsed || typeof parsed !== 'object') throw new Error(`JSON-LD does not parse: ${rel}`);
  }
  if (docsPage.test(rel) && !bodies.length) throw new Error(`docs page is missing JSON-LD: ${rel}`);
}

const pngMagic = '89504e470d0a1a0a';

export async function assertReachability(root) {
  const read = async (rel) => readFile(path.join(root, rel), 'utf8');
  let llms = '';
  try {
    llms = await read('llms-full.txt');
  } catch {
    throw new Error('llms-full.txt is missing');
  }
  if (!/\bOTZ\b/.test(llms) || llms.startsWith('---')) throw new Error('llms-full.txt is missing release text');
  let security = '';
  try {
    security = await read('.well-known/security.txt');
  } catch {
    throw new Error('security.txt is missing');
  }
  for (const field of ['Contact:', 'Expires:', 'Preferred-Languages:', 'Canonical:', 'Policy:']) {
    if (!security.includes(field)) throw new Error(`security.txt is missing ${field}`);
  }
  let feed = '';
  try {
    feed = await read('releases.xml');
  } catch {
    throw new Error('releases.xml is missing');
  }
  if (!feed.includes('http://www.w3.org/2005/Atom') || !feed.includes('<entry')) {
    throw new Error('releases.xml is not an Atom feed');
  }
  let sitemap = '';
  try {
    sitemap = await read('sitemap.xml');
  } catch {
    throw new Error('sitemap.xml is missing');
  }
  if (!/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(sitemap)) throw new Error('sitemap.xml is missing a real lastmod');
  const names = await readdir(root, { recursive: true });
  const cards = names.map((name) => posix(String(name))).filter((rel) => /^og\/docs\/.+\.png$/i.test(rel));
  if (!cards.length) throw new Error('doc social images are missing');
  const sample = await readFile(path.join(root, cards[0]));
  if (sample.subarray(0, 8).toString('hex') !== pngMagic) throw new Error('doc social image is not a PNG');
  const rootNames = await readdir(root);
  const keys = rootNames.filter((name) => /^[0-9a-f]{32}\.txt$/.test(name));
  if (!keys.length) throw new Error('IndexNow key file is missing');
  for (const name of keys) {
    const body = (await read(name)).trim();
    if (body !== name.slice(0, -4)) throw new Error('IndexNow key file does not match its name');
  }
  const expires = /^Expires:\s*(\d{4}-\d{2}-\d{2}T00:00:00Z)\s*$/m.exec(security);
  if (!expires) throw new Error('security.txt Expires is not a UTC midnight date');
  const days = (Date.parse(expires[1]) - Date.now()) / 86_400_000;
  if (!(days > 0 && days < 365)) throw new Error('security.txt Expires is outside the one-year limit');
  const notices = {
    'index.html': ['Tibia is a registered trademark of CipSoft GmbH', 'Rights holders: report concerns via GitHub Issues or GitHub Security.', '/en/legal/', 'https://github.com/bitebait/otz/issues', 'https://github.com/bitebait/otz/security'],
    'en/index.html': ['Tibia is a registered trademark of CipSoft GmbH', 'Rights holders: report concerns via GitHub Issues or GitHub Security.', 'TFS 0.4 r3777 (Fir3element)'],
    'es/index.html': ['Tibia es una marca registrada de CipSoft GmbH', 'Titulares de derechos: usa GitHub Issues o GitHub Security.', 'TFS 0.4 r3777 (Fir3element)'],
    'pt-br/index.html': ['Tibia é marca registrada da CipSoft GmbH', 'Titulares de direitos: entre em contato via GitHub Issues ou GitHub Security.', 'TFS 0.4 r3777 (Fir3element)'],
    'en/legal/index.html': ['Tibia is a registered trademark of CipSoft GmbH', 'Rights holders: report concerns via GitHub Issues or GitHub Security.', 'TFS 0.4 r3777 (Fir3element)'],
    'es/legal/index.html': ['Tibia es una marca registrada de CipSoft GmbH', 'Titulares de derechos: usa GitHub Issues o GitHub Security.', 'TFS 0.4 r3777 (Fir3element)'],
    'pt-br/legal/index.html': ['Tibia é marca registrada da CipSoft GmbH', 'Titulares de direitos: entre em contato via GitHub Issues ou GitHub Security.', 'TFS 0.4 r3777 (Fir3element)'],
  };
  for (const [rel, phrases] of Object.entries(notices)) {
    let html = '';
    try {
      html = await read(rel);
    } catch {
      throw new Error(`legal notice page is missing: ${rel}`);
    }
    const text = html.replace(/<[^>]+>/g, '');
    for (const phrase of phrases) {
      const haystack = phrase.startsWith('/') || phrase.startsWith('http') ? html : text;
      if (!haystack.includes(phrase)) throw new Error(`legal notice is missing on ${rel}`);
    }
  }
  for (const rel of ['en/faq/index.html', 'es/faq/index.html', 'pt-br/faq/index.html']) {
    let html = '';
    try {
      html = await read(rel);
    } catch {
      throw new Error(`FAQ page is missing: ${rel}`);
    }
    const found = jsonLdBodies(html).flatMap((body) => {
      const parsed = JSON.parse(body);
      return Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed];
    }).find((node) => node?.['@type'] === 'FAQPage');
    if (!found || !Array.isArray(found.mainEntity) || found.mainEntity.length < 10) {
      throw new Error(`FAQPage is missing: ${rel}`);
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
    if (unwrappedMarkdownTable(text)) throw new Error(`markdown table is outside its scroll container: ${rel}`);
    if (docsPage.test(rel)) {
      docs += 1;
      if (!sidebarHasPopover(text)) throw new Error(`docs sidebar is missing the popover attribute: ${rel}`);
    }
    assertJsonLd(text, rel);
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
  await assertReachability(dir);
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
