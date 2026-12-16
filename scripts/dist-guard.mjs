import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { assertHeaderPolicy, markdownRegions, scriptHashes } from './cloudflare-headers.mjs';
import { publishedJavascriptHref } from './markdown-guard.mjs';

// Room for a few more inline scripts before a Content-Security-Policy line
// reaches the 2000 character header limit.
export const maxInlineScriptHashes = 24;

const contentExtensions = new Set(['.html', '.htm', '.txt', '.xml', '.svg']);
const placeholder = /\{\{[^{}\n]*\}\}/;
const docsPage = /^(?:en|es|pt-br)\/docs\/.+\.html$/i;

function posix(value) {
  return value.split(path.sep).join('/');
}

export function sidebarHasPopover(html) {
  const tag = html.match(/<[^>]*\bid=["']starlight__sidebar["'][^>]*>/i);
  if (!tag) return false;
  return /(?:^|[\s<])popover(?:[\s=/>]|$)/i.test(tag[0]);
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

export function inlineHandlerAttribute(html) {
  const tag = /<[a-zA-Z][\w:-]*(\s[^<>]*)?>/g;
  const handler = /(?:^|\s)on[a-z]{3,}\s*=/i;
  const visible = keepOpeningTags(html);
  let match;
  while ((match = tag.exec(visible))) {
    if (handler.test(match[1] || '')) return true;
  }
  return false;
}

const pendingPlaceholder = /\{\{PENDING_[A-Za-z0-9_:.-]+\}\}/;
const jsonLdType = /\btype\s*=\s*(?:"application\/ld\+json"|'application\/ld\+json'|application\/ld\+json)(?=[\s/]|$)/i;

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
    if (ext !== '.html' && ext !== '.htm') continue;
    htmlFiles += 1;
    if (publishedJavascriptHref(text)) throw new Error(`published page includes a javascript URL: ${rel}`);
    if (inlineHandlerAttribute(text)) throw new Error(`published page includes an inline event handler: ${rel}`);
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
  if (ms > 2000) throw new Error(`dist guard exceeded 2000ms (${ms})`);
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
