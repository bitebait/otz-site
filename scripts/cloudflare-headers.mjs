import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';

const required = [
  'X-Content-Type-Options: nosniff',
  'Referrer-Policy: strict-origin-when-cross-origin',
  'Strict-Transport-Security:',
  'Cross-Origin-Opener-Policy: same-origin',
  'Cross-Origin-Resource-Policy: same-origin',
  'Permissions-Policy:',
  "script-src-attr 'none'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
  '/fonts/*',
  '/en/servers/submit/',
  '/es/servers/submit/',
  '/pt-br/servers/submit/',
];

const submitPaths = ['/en/servers/submit/', '/es/servers/submit/', '/pt-br/servers/submit/'];

export function headerBlocks(source) {
  const blocks = [];
  let current = null;
  for (const line of source.split('\n')) {
    if (line.startsWith('/')) {
      current = { path: line.trim(), lines: [] };
      blocks.push(current);
    } else if (current) {
      current.lines.push(line);
    }
  }
  return blocks;
}

export function assertHeaderPolicy(source) {
  const missing = required.filter((header) => !source.includes(header));
  if (missing.length) throw new Error(`security headers are incomplete: ${missing.join(', ')}`);
  if (/script-src [^;\n]*'unsafe-inline'/.test(source)) throw new Error('script-src must not allow unsafe-inline');
  if (source.split('\n').some((line) => line.length > 2000)) {
    throw new Error('Content-Security-Policy exceeds the Cloudflare Pages header line limit');
  }
  const blocks = headerBlocks(source);
  const global = blocks.find((block) => block.path === '/*');
  const globalCsp = global?.lines.find((line) => line.includes('Content-Security-Policy:'));
  if (!globalCsp || globalCsp.includes('challenges.cloudflare.com') || !globalCsp.includes("default-src 'self'")) {
    throw new Error('the site-wide policy must stay limited to this site');
  }
  const allowedConnect = new Set(["'self'", 'https://cloudflareinsights.com']);
  const globalConnect = (/connect-src ([^;\n]+)/.exec(globalCsp)?.[1] || '').trim().split(/\s+/).filter(Boolean);
  if (!globalConnect.length || globalConnect.some((token) => !allowedConnect.has(token))) {
    throw new Error('site-wide connections must stay on this site or Cloudflare Web Analytics');
  }
  for (const path of submitPaths) {
    const block = blocks.find((item) => item.path === path);
    const lines = block?.lines || [];
    let detached = false;
    for (const line of lines) {
      if (/^\s*Content-Security-Policy:/.test(line)) break;
      if (/^\s*!\s*Content-Security-Policy\s*$/.test(line)) detached = true;
    }
    if (!detached) throw new Error(`submit policy must replace the site-wide policy for ${path}`);
    const csp = lines.find((line) => line.includes('Content-Security-Policy:'));
    if (!csp) throw new Error(`missing submit policy for ${path}`);
    if (!/script-src [^;\n]*https:\/\/challenges\.cloudflare\.com/.test(csp)) throw new Error(`submit script policy is incomplete for ${path}`);
    if (!/frame-src [^;\n]*https:\/\/challenges\.cloudflare\.com/.test(csp)) throw new Error(`submit frame policy is incomplete for ${path}`);
    const connect = (/connect-src ([^;\n]+)/.exec(csp)?.[1] || '').trim().split(/\s+/).filter(Boolean);
    if (!connect.length || connect.some((token) => !allowedConnect.has(token))) {
      throw new Error(`submit connections must stay on this site or Cloudflare Web Analytics for ${path}`);
    }
  }
  for (const block of blocks) {
    if (block.path === '/*' || submitPaths.includes(block.path)) continue;
    if (block.lines.some((line) => line.includes('challenges.cloudflare.com'))) {
      throw new Error(`external challenge script is limited to the submit pages: ${block.path}`);
    }
  }
}

export function injectScriptHashes(source, hashes) {
  if (!hashes || hashes.size === 0) throw new Error('no inline script hash was produced');
  const digestList = [...hashes].sort();
  const withHashes = source.replace(/script-src ([^;\n]+);/g, (_, allowed) => {
    const parts = allowed.split(/\s+/).filter(Boolean);
    const keywords = parts.filter((part) => !part.startsWith("'sha256-"));
    const digests = [...new Set([...parts.filter((part) => part.startsWith("'sha256-")), ...digestList])].sort();
    return `script-src ${[...keywords, ...digests].join(' ')};`;
  });
  if (!withHashes.includes("'sha256-")) throw new Error('Content-Security-Policy did not receive script hashes');
  const scriptLines = withHashes.split('\n').filter((line) => /(?:^|\s)script-src /.test(line));
  for (const line of scriptLines) {
    for (const hash of digestList) {
      if (!line.includes(hash)) throw new Error('Content-Security-Policy did not receive script hashes');
    }
  }
  return withHashes;
}

export function markdownRegions(html) {
  const regions = [];
  const open = /<([a-zA-Z][\w:-]*)\b[^>]*\bsl-markdown-content\b[^>]*>/g;
  let match;
  while ((match = open.exec(html))) {
    const tag = match[1];
    const rest = html.slice(match.index + match[0].length);
    const token = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
    let depth = 1;
    let inner = '';
    let closed = false;
    let tokenMatch;
    while ((tokenMatch = token.exec(rest))) {
      depth += tokenMatch[1] ? -1 : 1;
      if (depth === 0) {
        inner = rest.slice(0, tokenMatch.index);
        closed = true;
        break;
      }
    }
    // An unclosed region still has to be scanned. Dropping it hides a bare table.
    if (!closed) {
      regions.push(rest);
      break;
    }
    regions.push(inner);
    if (inner) open.lastIndex = match.index + match[0].length + inner.length;
  }
  return regions;
}

export function inlineScriptBodies(html) {
  const bodies = [];
  for (const [, attrs, content] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\bsrc\s*=/i.test(attrs) || !content.trim()) continue;
    if (/\stype\s*=\s*["']application\/ld\+json["']/i.test(attrs)) continue;
    bodies.push(content);
  }
  return bodies;
}

export function assertDocsInlineScripts(html, label = 'document') {
  for (const region of markdownRegions(html)) {
    if (inlineScriptBodies(region).length) throw new Error(`Unauthorized inline script in docs content: ${label}`);
  }
}

export function scriptHashes(html) {
  const hashes = new Set();
  for (const content of inlineScriptBodies(html)) {
    const digest = createHash('sha256').update(content.replace(/\r\n?/g, '\n')).digest('base64');
    hashes.add(`'sha256-${digest}'`);
  }
  return hashes;
}

export default function cloudflareHeaders() {
  return {
    name: 'otz-cloudflare-headers',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const hashes = new Set();
        const output = new URL('_headers', dir);
        const entries = await readdir(dir, { recursive: true });
        for (const file of entries.filter((name) => String(name).endsWith('.html'))) {
          const html = await readFile(new URL(file, dir), 'utf8');
          assertDocsInlineScripts(html, file);
          for (const hash of scriptHashes(html)) hashes.add(hash);
        }
        const source = await readFile(output, 'utf8');
        const withHashes = injectScriptHashes(source, hashes);
        assertHeaderPolicy(withHashes);
        await writeFile(output, withHashes);
      },
    },
  };
}
