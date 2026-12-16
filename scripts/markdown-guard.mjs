import { readdir, readFile } from 'node:fs/promises';

const faults = [];
const rawActive = /<\s*(?:script|iframe|object|embed)\b|javascript:|\son[a-z]{3,}\s*=/i;
const activeUrlAttribute = /(?:xlink:href|formaction|action|href|src)\s*=\s*(?:["']\s*)?javascript:/i;

function character(code) {
  if (!Number.isInteger(code) || code < 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) return '';
  return String.fromCodePoint(code);
}

export function decodeEntities(value) {
  let current = String(value);
  for (let pass = 0; pass < 3; pass += 1) {
    const next = current
      .replace(/&#x([0-9a-f]{1,6});?/gi, (_, hex) => character(Number.parseInt(hex, 16)))
      .replace(/&#([0-9]{1,7});?/g, (_, dec) => character(Number(dec)))
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&apos;|&#39;/gi, "'")
      .replace(/&colon;/gi, ':')
      .replace(/&amp;/gi, '&');
    if (next === current) return current;
    current = next;
  }
  return current;
}

function stripControls(value) {
  return String(value).replace(/[\u0000-\u001F\u007F]/g, '');
}

function normalized(value) {
  return stripControls(decodeEntities(value));
}

export function clearMarkdownFaults() {
  faults.length = 0;
}

export function markdownFaults() {
  return faults.slice();
}

function fail(message) {
  faults.push(message);
  throw new Error(message);
}

function classList(node) {
  const value = node?.properties?.className ?? node?.properties?.class;
  if (Array.isArray(value)) return value.map(String);
  return String(value || '').split(/\s+/).filter(Boolean);
}

function collectText(node) {
  if (!node || typeof node !== 'object') return '';
  if (node.type === 'text' || node.type === 'raw') return String(node.value || '');
  return (node.children || []).map(collectText).join('');
}

function firstHeaderText(table) {
  const thead = (table.children || []).find((child) => child?.type === 'element' && child.tagName === 'thead');
  const row = (thead?.children || []).find((child) => child?.type === 'element' && child.tagName === 'tr');
  const cell = (row?.children || []).find((child) => child?.type === 'element' && (child.tagName === 'th' || child.tagName === 'td'));
  return cell ? collectText(cell).trim() : '';
}

export function wrapMarkdownTables(node) {
  if (!node || typeof node !== 'object' || !Array.isArray(node.children)) return;
  const wrappedParent = classList(node).includes('md-table-wrap');
  node.children = node.children.flatMap((child) => {
    wrapMarkdownTables(child);
    if (wrappedParent || child?.type !== 'element' || child.tagName !== 'table') return [child];
    child.properties = { ...(child.properties || {}), dataIndexCol: firstHeaderText(child) === '#' ? 'true' : 'false' };
    return [{
      type: 'element',
      tagName: 'div',
      properties: { className: ['md-table-wrap'], role: 'region', tabIndex: 0 },
      children: [child],
    }];
  });
}

export function visitMarkdown(node) {
  if (!node || typeof node !== 'object') return;
  if (node.type === 'raw' && typeof node.value === 'string') {
    const decoded = decodeEntities(node.value);
    if (rawActive.test(decoded) || /javascript:/i.test(stripControls(decoded))) {
      fail('Markdown cannot include raw active content');
    }
  }
  if (node.type === 'element' && node.tagName === 'a') {
    const href = node.properties?.href;
    const value = Array.isArray(href) ? href.join('') : href;
    if (typeof value === 'string' && /^\s*javascript:/i.test(normalized(value))) fail('Markdown cannot include a javascript URL');
    if (typeof value === 'string' && /^https?:/i.test(value)) {
      const current = node.properties.rel;
      const parts = new Set(String(Array.isArray(current) ? current.join(' ') : current || '').split(/\s+/).filter(Boolean));
      parts.add('noopener');
      parts.add('noreferrer');
      node.properties.rel = [...parts].join(' ');
    }
  }
  if (node.type === 'element' && /^(script|iframe|object|embed)$/.test(node.tagName || '')) {
    fail('Markdown cannot include active content');
  }
  if (node.type === 'element' && node.properties && Object.keys(node.properties).some((key) => /^on[a-z]{3,}/i.test(key))) {
    fail('Markdown cannot include an inline handler');
  }
  for (const child of node.children || []) visitMarkdown(child);
}

export function publishedJavascriptHref(html) {
  return activeUrlAttribute.test(normalized(html));
}

export function markdownGuard() {
  return {
    name: 'otz-markdown-guard',
    hooks: {
      'astro:build:start': () => {
        faults.length = 0;
      },
      'astro:build:done': async ({ dir }) => {
        if (faults.length) throw new Error(faults[0]);
        const entries = await readdir(dir, { recursive: true });
        for (const file of entries) {
          if (!String(file).endsWith('.html')) continue;
          const html = await readFile(new URL(file, dir), 'utf8');
          if (publishedJavascriptHref(html)) throw new Error(`Published page includes a javascript URL: ${file}`);
        }
      },
    },
  };
}
